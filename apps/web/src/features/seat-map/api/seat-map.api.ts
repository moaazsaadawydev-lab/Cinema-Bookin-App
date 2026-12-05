import { SeatBroadcastPayload, SOCKET_EVENTS, SeatStatus } from '@cinema/contracts';
import { apiFetch } from '../../../lib/api-client';

export const SEAT_MAP_EVENTS = SOCKET_EVENTS;

export function getInitialSeatStatuses(): Record<string, SeatStatus> {
  return {
    A1: SeatStatus.AVAILABLE,
    A2: SeatStatus.AVAILABLE,
    A3: SeatStatus.HELD,
    A4: SeatStatus.CONFIRMED,
  };
}

export async function holdShowtimeSeats(showtimeId: string, seatIds: string[]) {
  return apiFetch<SeatBroadcastPayload>('/reservations/hold', {
    method: 'POST',
    body: JSON.stringify({ showtimeId, seatIds }),
  });
}
