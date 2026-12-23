import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { RABBITMQ_TOPOLOGY } from './topology';

export interface ConsumeOptions {
  retryQueue?: string;
  maxRetries?: number;
}

export function shouldRetryMessage(retryCount: number, maxRetries: number): boolean {
  return retryCount < maxRetries;
}

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private readonly url: string;

  constructor(private readonly config: ConfigService) {
    const explicitUrl = this.config.get<string>('RABBITMQ_URL');
    if (explicitUrl) {
      this.url = explicitUrl;
    } else {
      const user = encodeURIComponent(this.config.get<string>('RABBITMQ_USER') ?? 'cinema');
      const pass = encodeURIComponent(this.config.get<string>('RABBITMQ_PASSWORD') ?? '');
      const host = this.config.get<string>('RABBITMQ_HOST') ?? 'rabbitmq';
      const port = this.config.get<number>('RABBITMQ_PORT') ?? 5672;
      this.url = pass ? `amqp://${user}:${pass}@${host}:${port}` : `amqp://${host}:${port}`;
    }
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureConnected();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`RabbitMQ connection deferred (broker may be offline): ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = null;
    this.connection = null;
  }

  async publish(routingKey: string, payload: unknown): Promise<void> {
    const ch = await this.ensureConnected();
    const body = Buffer.from(JSON.stringify(payload));
    ch.publish(RABBITMQ_TOPOLOGY.exchange, routingKey, body, {
      persistent: true,
      contentType: 'application/json',
    });
  }

  async consume<T>(
    queue: string,
    handler: (payload: T) => Promise<void>,
    options?: ConsumeOptions,
  ): Promise<void> {
    const ch = await this.ensureConnected();
    await ch.prefetch(10);

    const maxRetries = options?.maxRetries ?? RABBITMQ_TOPOLOGY.maxRetries;

    await ch.consume(queue, async (msg: ConsumeMessage | null) => {
      if (!msg) return;
      try {
        const parsed = JSON.parse(msg.content.toString('utf8')) as T;
        await handler(parsed);
        ch.ack(msg);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const currentRetries = Number(msg.properties.headers?.['x-retry-count'] ?? 0);

        if (options?.retryQueue && shouldRetryMessage(currentRetries, maxRetries)) {
          const nextRetry = currentRetries + 1;
          this.logger.warn(
            `Message on "${queue}" failed (${message}); scheduling retry ${nextRetry}/${maxRetries}`,
          );
          ch.sendToQueue(options.retryQueue, msg.content, {
            persistent: true,
            contentType: 'application/json',
            headers: {
              ...(msg.properties.headers ?? {}),
              'x-retry-count': nextRetry,
            },
          });
          ch.ack(msg);
          return;
        }

        this.logger.error(
          `Message on "${queue}" permanently failed after ${currentRetries} retr(ies): ${message}`,
        );
        ch.nack(msg, false, false);
      }
    });
  }

  private async ensureConnected(): Promise<Channel> {
    if (this.channel) {
      return this.channel;
    }

    const conn = await amqp.connect(this.url);
    conn.on('close', () => {
      this.connection = null;
      this.channel = null;
    });
    conn.on('error', (err) => {
      this.logger.error(`RabbitMQ connection error: ${err.message}`);
    });

    const ch = await conn.createChannel();
    await this.setupTopology(ch);

    this.connection = conn;
    this.channel = ch;
    this.logger.log('Connected to RabbitMQ and verified cinema topology');
    return ch;
  }

  private async setupTopology(ch: Channel): Promise<void> {
    await ch.assertExchange(RABBITMQ_TOPOLOGY.exchange, 'topic', { durable: true });
    await ch.assertExchange(RABBITMQ_TOPOLOGY.dlx, 'direct', { durable: true });

    await ch.assertQueue(RABBITMQ_TOPOLOGY.dlq, { durable: true });
    await ch.bindQueue(RABBITMQ_TOPOLOGY.dlq, RABBITMQ_TOPOLOGY.dlx, RABBITMQ_TOPOLOGY.dlq);

    await ch.assertQueue(RABBITMQ_TOPOLOGY.queues.notificationsDispatch, {
      durable: true,
      deadLetterExchange: RABBITMQ_TOPOLOGY.dlx,
      deadLetterRoutingKey: RABBITMQ_TOPOLOGY.dlq,
    });
    await ch.bindQueue(
      RABBITMQ_TOPOLOGY.queues.notificationsDispatch,
      RABBITMQ_TOPOLOGY.exchange,
      RABBITMQ_TOPOLOGY.routingKeys.notificationDispatch,
    );

    await ch.assertQueue(RABBITMQ_TOPOLOGY.queues.notificationsDispatchRetry, {
      durable: true,
      messageTtl: RABBITMQ_TOPOLOGY.retryTtlMs,
      deadLetterExchange: RABBITMQ_TOPOLOGY.exchange,
      deadLetterRoutingKey: RABBITMQ_TOPOLOGY.routingKeys.notificationDispatch,
    });
  }
}
