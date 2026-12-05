import { Injectable } from '@nestjs/common';
import {
  MediaOutputFormat,
  PresignUploadRequest,
  PresignUploadResponse,
  ProcessMediaRequest,
  ProcessMediaResponse,
} from '@cinema/contracts';
import { StorageService } from '@cinema/storage';
import { MediaProcessorService } from './media-processor.service';

@Injectable()
export class MediaService {
  constructor(
    private readonly storage: StorageService,
    private readonly processor: MediaProcessorService,
  ) {}

  async createPresignedUpload(input: PresignUploadRequest): Promise<PresignUploadResponse> {
    void this.storage;
    void input;
    return {
      objectKey: `raw/${input.purpose.toLowerCase()}/pending`,
      uploadUrl: '',
      expiresInSeconds: 300,
    };
  }

  async processUploadedMedia(input: ProcessMediaRequest): Promise<ProcessMediaResponse> {
    void this.processor;
    return {
      objectKey: `processed/${input.purpose.toLowerCase()}/pending`,
      publicUrl: '',
      format: input.edits?.format ?? MediaOutputFormat.WEBP,
    };
  }
}
