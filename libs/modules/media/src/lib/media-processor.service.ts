import { Injectable } from '@nestjs/common';
import { MediaEditOptions } from '@cinema/contracts';

@Injectable()
export class MediaProcessorService {
  async processImage(buffer: Buffer, options?: MediaEditOptions): Promise<Buffer> {
    void options;
    // Image editing (crop, rotate, resize, compress) via sharp will be implemented next.
    return buffer;
  }
}
