import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HoldSeatsRequest } from '@cinema/contracts';
import { ReservationsService } from './reservations.service';

@ApiTags('reservations')
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post('hold')
  holdSeats(@Body() body: HoldSeatsRequest) {
    return this.reservationsService.holdSeats(body);
  }
}
