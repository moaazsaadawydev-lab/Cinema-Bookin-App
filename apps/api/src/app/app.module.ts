import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateBackendEnv } from '@cinema/config';
import { DatabaseModule } from '@cinema/database';
import { CacheModule } from '@cinema/cache';
import { MessagingModule } from '@cinema/messaging';
import { StorageModule } from '@cinema/storage';
import { AuthModule } from '@cinema/module-auth';
import { CatalogModule } from '@cinema/module-catalog';
import { VenuesModule } from '@cinema/module-venues';
import { ShowtimesModule } from '@cinema/module-showtimes';
import { ReservationsModule } from '@cinema/module-reservations';
import { PaymentsModule } from '@cinema/module-payments';
import { TicketingModule } from '@cinema/module-ticketing';
import { NotificationsModule } from '@cinema/module-notifications';
import { MediaModule } from '@cinema/module-media';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateBackendEnv,
    }),
    DatabaseModule,
    CacheModule,
    MessagingModule,
    StorageModule,
    AuthModule,
    CatalogModule,
    VenuesModule,
    ShowtimesModule,
    ReservationsModule,
    PaymentsModule,
    TicketingModule,
    NotificationsModule,
    MediaModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
