import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service';
import { RateLimitGuard } from './rate-limit.guard';
import { RedisSocketEmitterService } from './redis-socket-emitter.service';

@Global()
@Module({
  providers: [CacheService, RateLimitGuard, RedisSocketEmitterService],
  exports: [CacheService, RateLimitGuard, RedisSocketEmitterService],
})
export class CacheModule {}
