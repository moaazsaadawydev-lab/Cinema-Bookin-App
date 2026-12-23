import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Emitter } from '@socket.io/redis-emitter';
import Redis from 'ioredis';
import { createRedisClient, REDIS_ADAPTER_KEY } from './redis.config';

@Injectable()
export class RedisSocketEmitterService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisSocketEmitterService.name);
  private readonly pubClient: Redis;
  private emitter: Emitter | null = null;

  constructor(private readonly config: ConfigService) {
    this.pubClient = createRedisClient(this.config);
    this.pubClient.on('error', (err) => {
      this.logger.warn(`Redis Socket emitter error: ${err.message}`);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.pubClient.connect();
      this.emitter = new Emitter(this.pubClient, { key: REDIS_ADAPTER_KEY });
      this.logger.log('Redis Socket.IO cross-process emitter ready');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Redis Socket emitter deferred: ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pubClient.quit().catch(() => undefined);
    this.emitter = null;
  }

  emitToRoom(room: string, event: string, payload: unknown): boolean {
    if (!this.emitter) {
      return false;
    }
    this.emitter.to(room).emit(event, payload);
    return true;
  }
}
