import { MovieList } from '@/features/movies/MovieList';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Cinema Ticket Booking</h1>
        <p className="mt-1 text-sm text-slate-400">
          Nx Modular Monolith + NestJS + Next.js + PostgreSQL + Redis + RabbitMQ + MinIO
        </p>
      </div>
      <MovieList movies={[]} />
    </div>
  );
}
