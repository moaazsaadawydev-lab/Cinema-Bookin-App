import Link from 'next/link';
import { MovieDto } from '@cinema/contracts';
import { Badge, Card } from '@cinema/ui';

export function MovieList({ movies }: { movies: MovieDto[] }) {
  if (movies.length === 0) {
    return (
      <Card title="Now Showing">
        <p className="text-sm text-slate-300">
          Catalog module is connected. Add movies in Part 3 to display showtimes here.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {movies.map((movie) => (
        <Card key={movie.id} title={movie.title}>
          <div className="mb-3 flex items-center gap-2">
            <Badge>{movie.genre}</Badge>
            <Badge tone="warning">{movie.ageRating}</Badge>
          </div>
          <p className="mb-4 text-sm text-slate-300">{movie.description}</p>
          <Link
            href={`/movies/${movie.id}`}
            className="text-sm font-medium text-amber-400 hover:underline"
          >
            View Showtimes
          </Link>
        </Card>
      ))}
    </div>
  );
}
