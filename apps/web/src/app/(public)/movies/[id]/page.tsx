import Link from 'next/link';
import { Card } from '@cinema/ui';

export default async function MovieDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Card title={`Movie Details (${id})`}>
      <p className="mb-4 text-sm text-slate-300">Showtimes for this movie will appear here.</p>
      <Link href="/showtimes/demo" className="text-sm font-semibold text-amber-400 hover:underline">
        Open Sample Showtime Seat Map
      </Link>
    </Card>
  );
}
