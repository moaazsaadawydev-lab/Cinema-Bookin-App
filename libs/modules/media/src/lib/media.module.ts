import { Module } from '@nestjs/common';
import { MediaProcessorService } from './media-processor.service';
import { MediaService } from './media.service';

@Module({
  providers: [MediaService, MediaProcessorService],
  exports: [MediaService, MediaProcessorService],
})
export class MediaModule {}
