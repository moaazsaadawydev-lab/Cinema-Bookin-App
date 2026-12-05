'use client';

import { useEffect, useState } from 'react';
import { SeatBroadcastPayload, SeatStatus, SOCKET_EVENTS } from '@cinema/contracts';
import { getSocket } from '../../../lib/socket-client';

export function useLiveSeatMap(
  showtimeId: string,
  initialSeats: Record<string, SeatStatus>,
) {
  const [seatStatus, setSeatStatus] = useState<Record<string, SeatStatus>>(initialSeats);

  useEffect(() => {
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.JOIN_SHOWTIME, { showtimeId });

    const onHeld = (payload: SeatBroadcastPayload) => {
      setSeatStatus((prev) => {
        const next = { ...prev };
        for (const id of payload.seatIds) next[id] = SeatStatus.HELD;
        return next;
      });
    };

    const onReleased = (payload: SeatBroadcastPayload) => {
      setSeatStatus((prev) => {
        const next = { ...prev };
        for (const id of payload.seatIds) next[id] = SeatStatus.AVAILABLE;
        return next;
      });
    };

    const onConfirmed = (payload: SeatBroadcastPayload) => {
      setSeatStatus((prev) => {
        const next = { ...prev };
        for (const id of payload.seatIds) next[id] = SeatStatus.CONFIRMED;
        return next;
      });
    };

    socket.on(SOCKET_EVENTS.SEAT_HELD, onHeld);
    socket.on(SOCKET_EVENTS.SEAT_RELEASED, onReleased);
    socket.on(SOCKET_EVENTS.SEAT_CONFIRMED, onConfirmed);

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_SHOWTIME, { showtimeId });
      socket.off(SOCKET_EVENTS.SEAT_HELD, onHeld);
      socket.off(SOCKET_EVENTS.SEAT_RELEASED, onReleased);
      socket.off(SOCKET_EVENTS.SEAT_CONFIRMED, onConfirmed);
    };
  }, [showtimeId]);

  return seatStatus;
}
