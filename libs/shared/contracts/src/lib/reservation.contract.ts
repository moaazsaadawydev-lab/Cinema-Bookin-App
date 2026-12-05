import { SeatType } from './venue.contract';

export enum SeatStatus {
  AVAILABLE = 'AVAILABLE',
  HELD = 'HELD',
  CONFIRMED = 'CONFIRMED',
}

export enum BookingStatus {
  PENDING_HOLD = 'PENDING_HOLD',
  CONFIRMED = 'CONFIRMED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export interface ShowtimeSeatDto {
  seatId: string;
  seatCode: string;
  rowLabel: string;
  seatNumber: number;
  type: SeatType;
  status: SeatStatus;
  priceCents: number;
}

export interface ShowtimeSeatMapResponse {
  showtimeId: string;
  seats: ShowtimeSeatDto[];
}

export interface HoldSeatsRequest {
  showtimeId: string;
  seatIds: string[];
}

export interface HoldSeatsResponse {
  bookingId: string;
  showtimeId: string;
  seatIds: string[];
  totalCents: number;
  expiresAt: string;
}

export const SOCKET_EVENTS = {
  JOIN_SHOWTIME: 'join:showtime',
  LEAVE_SHOWTIME: 'leave:showtime',
  SEAT_HELD: 'seat.held',
  SEAT_RELEASED: 'seat.released',
  SEAT_CONFIRMED: 'seat.confirmed',
} as const;

export interface SeatBroadcastPayload {
  showtimeId: string;
  seatIds: string[];
  expiresAt?: string;
}

export function showtimeRoom(showtimeId: string): string {
  return `showtime:${showtimeId}`;
}
