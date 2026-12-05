import { Injectable } from '@nestjs/common';
import { ShowtimeDto } from '@cinema/contracts';

@Injectable()
export class ShowtimesService {
  listShowtimes(): ShowtimeDto[] {
    return [];
  }
}
