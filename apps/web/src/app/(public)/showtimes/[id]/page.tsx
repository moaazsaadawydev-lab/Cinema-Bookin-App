import { SeatGrid } from '@/features/seat-map/components/SeatGrid';
import { getInitialSeatStatuses } from '@/features/seat-map/api/seat-map.api';

export default async function ShowtimeSeatMapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialSeats = getInitialSeatStatuses();

  return <SeatGrid showtimeId={id} initialSeats={initialSeats} />;
}
