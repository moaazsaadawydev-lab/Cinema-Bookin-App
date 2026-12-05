import { Injectable } from '@nestjs/common';
import { HoldSeatsRequest, HoldSeatsResponse } from '@cinema/contracts';
import { ReservationsGateway } from './reservations.gateway';
import { ReservationsRepository } from './reservations.repository';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly gateway: ReservationsGateway,
  ) {}

  async holdSeats(input: HoldSeatsRequest): Promise<HoldSeatsResponse> {
    const response = await this.repository.createHoldSkeleton(input);
    this.gateway.emitSeatsHeld({
      showtimeId: response.showtimeId,
      seatIds: response.seatIds,
      expiresAt: response.expiresAt,
    });
    return response;
  }
}
