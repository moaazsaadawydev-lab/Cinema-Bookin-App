import { Injectable } from '@nestjs/common';
import { HoldSeatsRequest, HoldSeatsResponse } from '@cinema/contracts';

@Injectable()
export class ReservationsRepository {
  async createHoldSkeleton(input: HoldSeatsRequest): Promise<HoldSeatsResponse> {
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    return {
      bookingId: 'pending-part-4-db-implementation',
      showtimeId: input.showtimeId,
      seatIds: input.seatIds,
      totalCents: input.seatIds.length * 1500,
      expiresAt,
    };
  }
}
