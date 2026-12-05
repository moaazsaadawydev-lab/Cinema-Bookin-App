export interface MovieDto {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  ageRating: string;
  genre: string;
  posterUrl: string | null;
  releaseDate: string;
}
