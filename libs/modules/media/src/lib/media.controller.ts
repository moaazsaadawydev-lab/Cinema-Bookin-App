import { Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PresignUploadDto } from './dto/presign-upload.dto';
import { ProcessMediaDto } from './dto/process-media.dto';
import { MediaService } from './media.service';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('presign')
  @ApiOperation({ summary: 'Create a presigned MinIO PUT URL for raw media upload' })
  createPresignedUpload(@Body() body: PresignUploadDto) {
    return this.mediaService.createPresignedUpload(body);
  }

  @Post('process')
  @ApiOperation({ summary: 'Scan, edit (crop/rotate/compress), and publish uploaded media' })
  processMedia(@Body() body: ProcessMediaDto) {
    return this.mediaService.processUploadedMedia(body);
  }

  @Get('url')
  @ApiOperation({ summary: 'Create a temporary signed download URL with safe attachment headers' })
  @ApiQuery({ name: 'key', required: true })
  getSignedUrl(@Query('key') key: string) {
    return this.mediaService.getSignedDownloadUrl(key);
  }

  @Delete()
  @ApiOperation({ summary: 'Delete a stored media object from MinIO' })
  @ApiQuery({ name: 'key', required: true })
  deleteMedia(@Query('key') key: string) {
    return this.mediaService.deleteMedia(key);
  }
}
