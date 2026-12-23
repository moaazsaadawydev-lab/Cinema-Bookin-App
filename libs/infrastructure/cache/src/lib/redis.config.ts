import { ConfigService } from '@nestjs/config';
import Redis, { RedisOptions } from 'ioredis';

export const REDIS_ADAPTER_KEY = 'cinema-socketio';

export function createRedisClient(config: ConfigService): Redis {
  const explicitUrl = config.get<string>('REDIS_URL');
  if (explicitUrl) {
    return new Redis(explicitUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
  }

  const options: RedisOptions = {
    host: config.get<string>('REDIS_HOST') ?? 'redis',
    port: Number(config.get<number>('REDIS_PORT') ?? 6379),
    username: config.get<string>('REDIS_USER') || undefined,
    password: config.get<string>('REDIS_PASSWORD') || undefined,
    maxRetriesPerRequest: null,
    lazyConnect: true,
  };

  return new Redis(options);
}
