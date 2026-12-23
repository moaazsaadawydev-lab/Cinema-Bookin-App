import { INestApplicationContext, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { ServerOptions } from 'socket.io';
import { createRedisClient, REDIS_ADAPTER_KEY } from './redis.config';

export const REDIS_ADAPTER_CONFIG = {
  channelPrefix: REDIS_ADAPTER_KEY,
} as const;

export class RedisIoAdapter extends IoAdapter {
  private readonly adapterLogger = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;
  private pubClient: Redis | null = null;
  private subClient: Redis | null = null;

  constructor(
    app: INestApplicationContext,
    private readonly config: ConfigService,
  ) {
    super(app);
  }

  async connectToRedis(): Promise<void> {
    const pub = createRedisClient(this.config);
    const sub = pub.duplicate();
    await Promise.all([pub.connect(), sub.connect()]);

    this.pubClient = pub;
    this.subClient = sub;
    this.adapterConstructor = createAdapter(pub, sub, {
      key: REDIS_ADAPTER_KEY,
    });
    this.adapterLogger.log('Socket.IO Redis adapter connected');
  }

  override createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }

  async disconnect(): Promise<void> {
    await Promise.all([
      this.pubClient?.quit().catch(() => undefined),
      this.subClient?.quit().catch(() => undefined),
    ]);
  }
}
