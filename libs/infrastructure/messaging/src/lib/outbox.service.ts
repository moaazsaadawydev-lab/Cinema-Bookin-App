import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@cinema/database';
import { Prisma } from '@prisma/client';
import { RabbitMqService } from './rabbitmq.service';

interface LockedOutboxRow {
  id: string;
  eventType: string;
  payload: unknown;
}

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rabbitMq: RabbitMqService,
  ) {}

  async enqueue(
    eventType: string,
    payload: Record<string, unknown>,
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const client = tx ?? this.prisma;
    const record = await client.outboxEvent.create({
      data: {
        eventType,
        payload: payload as Prisma.InputJsonValue,
        isPublished: false,
      },
    });
    return record.id;
  }

  async publishPendingBatch(limit = 50): Promise<number> {
    if (!this.prisma.isReady()) {
      return 0;
    }

    return this.prisma.$transaction(async (tx) => {
      const pending = await tx.$queryRaw<LockedOutboxRow[]>`
        SELECT id, "eventType", payload
        FROM outbox_events
        WHERE "isPublished" = false
        ORDER BY "createdAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;

      let publishedCount = 0;
      for (const event of pending) {
        try {
          await this.rabbitMq.publish(event.eventType, event.payload);
          await tx.outboxEvent.update({
            where: { id: event.id },
            data: {
              isPublished: true,
              publishedAt: new Date(),
            },
          });
          publishedCount += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.logger.warn(`Failed publishing outbox event ${event.id}: ${message}`);
          break;
        }
      }

      return publishedCount;
    });
  }
}
