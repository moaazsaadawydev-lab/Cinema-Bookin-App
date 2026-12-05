import { Injectable } from '@nestjs/common';
import { MovieDto } from '@cinema/contracts';

@Injectable()
export class CatalogService {
  listMovies(): MovieDto[] {
    return [];
  }
}
