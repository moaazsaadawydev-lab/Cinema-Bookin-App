import { Module } from '@nestjs/common';
import { ReservationsController } from './reservations.controller';
import { ReservationsGateway } from './reservations.gateway';
import { ReservationsRepository } from './reservations.repository';
import { ReservationsService } from './reservations.service';

@Module({
  controllers: [ReservationsController],
  providers: [ReservationsRepository, ReservationsService, ReservationsGateway],
  exports: [ReservationsService],
})
export class ReservationsModule {}
