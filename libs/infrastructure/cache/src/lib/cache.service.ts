import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { createRedisClient } from './redis.config';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly client: Redis;
  private ready = false;

  constructor(private readonly config: ConfigService) {
    this.client = createRedisClient(this.config);
    this.client.on('ready', () => {
      this.ready = true;
    });
    this.client.on('error', (err) => {
      this.ready = false;
      this.logger.warn(`Redis cache error: ${err.message}`);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
      this.ready = true;
      this.logger.log('Connected to Redis cache');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Redis cache connection deferred: ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit().catch(() => undefined);
    this.ready = false;
  }

  isReady(): boolean {
    return this.ready;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.ready) return null;
    const raw = await this.client.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    if (!this.ready) return;
    await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    if (!this.ready) return;
    await this.client.del(key);
  }
}
