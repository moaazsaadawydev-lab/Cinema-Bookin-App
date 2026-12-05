'use client';

import { useState } from 'react';
import { SeatStatus } from '@cinema/contracts';
import { Badge, Button, Card } from '@cinema/ui';
import { useLiveSeatMap } from '../hooks/useLiveSeatMap';

export function SeatGrid({
  showtimeId,
  initialSeats,
}: {
  showtimeId: string;
  initialSeats: Record<string, SeatStatus>;
}) {
  const seatStatus = useLiveSeatMap(showtimeId, initialSeats);
  const [selected, setSelected] = useState<string[]>([]);

  const toggleSeat = (seatId: string) => {
    if (seatStatus[seatId] !== SeatStatus.AVAILABLE) return;
    setSelected((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId],
    );
  };

  return (
    <Card title={`Showtime Seat Map (${showtimeId})`}>
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone="success">Available</Badge>
        <Badge tone="warning">Held</Badge>
        <Badge tone="danger">Booked</Badge>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {Object.entries(seatStatus).map(([seatId, status]) => {
          const isSelected = selected.includes(seatId);
          return (
            <Button
              key={seatId}
              variant={isSelected ? 'primary' : 'secondary'}
              disabled={status !== SeatStatus.AVAILABLE}
              onClick={() => toggleSeat(seatId)}
            >
              {seatId} ({status})
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
