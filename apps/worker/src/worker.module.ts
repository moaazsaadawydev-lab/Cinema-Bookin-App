import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { validateBackendEnv } from '@cinema/config';
import { DatabaseModule } from '@cinema/database';
import { CacheModule } from '@cinema/cache';
import { MessagingModule } from '@cinema/messaging';
import { StorageModule } from '@cinema/storage';
import { NotificationsModule } from '@cinema/module-notifications';
import { TicketingModule } from '@cinema/module-ticketing';
import { HoldExpirationJob } from './jobs/hold-expiration.job';
import { NotificationConsumerJob } from './jobs/notification-consumer.job';
import { OutboxRelayJob } from './jobs/outbox-relay.job';
import { TicketConsumerJob } from './jobs/ticket-consumer.job';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateBackendEnv,
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    CacheModule,
    MessagingModule,
    StorageModule,
    TicketingModule,
    NotificationsModule,
  ],
  providers: [
    OutboxRelayJob,
    HoldExpirationJob,
    TicketConsumerJob,
    NotificationConsumerJob,
  ],
})
export class WorkerModule {}
