import { Module } from '@nestjs/common';
import { ClamAvService } from './clamav.service';
import { MediaController } from './media.controller';
import { MediaProcessorService } from './media-processor.service';
import { MediaService } from './media.service';

@Module({
  controllers: [MediaController],
  providers: [MediaService, MediaProcessorService, ClamAvService],
  exports: [MediaService, MediaProcessorService],
})
export class MediaModule {}
