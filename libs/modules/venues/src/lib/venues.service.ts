import { Injectable } from '@nestjs/common';
import { CinemaDto } from '@cinema/contracts';

@Injectable()
export class VenuesService {
  listCinemas(): CinemaDto[] {
    return [];
  }
}
