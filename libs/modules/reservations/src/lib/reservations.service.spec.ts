import { jest } from '@jest/globals';
import { ReservationsGateway } from './reservations.gateway';
import { ReservationsRepository } from './reservations.repository';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  it('returns hold response and broadcasts held seats', async () => {
    const repository = new ReservationsRepository();
    const gateway = { emitSeatsHeld: jest.fn() } as unknown as ReservationsGateway;
    const service = new ReservationsService(repository, gateway);

    const result = await service.holdSeats({
      showtimeId: 'show-1',
      seatIds: ['A1', 'A2'],
    });

    expect(result.showtimeId).toBe('show-1');
    expect(result.seatIds).toEqual(['A1', 'A2']);
    expect(result.totalCents).toBe(3000);
    expect(gateway.emitSeatsHeld).toHaveBeenCalledWith(
      expect.objectContaining({
        showtimeId: 'show-1',
        seatIds: ['A1', 'A2'],
      }),
    );
  });
});
