import { BadRequestException, Injectable } from '@nestjs/common';
import {
  MEDIA_PRESETS,
  MediaPurpose,
  PresignUploadRequest,
  PresignUploadResponse,
  ProcessMediaRequest,
  ProcessMediaResponse,
  SignedMediaUrlResponse,
} from '@cinema/contracts';
import { StorageService } from '@cinema/storage';
import { randomUUID } from 'crypto';
import { ClamAvService } from './clamav.service';
import { MediaProcessorService } from './media-processor.service';
import { assertSafeObjectKey, assertValidMagicBytes } from './media-security.util';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const PRESIGN_EXPIRES_SECONDS = 300;

@Injectable()
export class MediaService {
  constructor(
    private readonly storage: StorageService,
    private readonly processor: MediaProcessorService,
    private readonly clamAv: ClamAvService,
  ) {}

  async createPresignedUpload(input: PresignUploadRequest): Promise<PresignUploadResponse> {
    const preset = MEDIA_PRESETS[input.purpose];

    if (!preset.allowedMimeTypes.includes(input.contentType)) {
      throw new BadRequestException(
        `Content type "${input.contentType}" is not allowed for ${input.purpose}`,
      );
    }

    if (input.fileSizeBytes <= 0 || input.fileSizeBytes > preset.maxSizeBytes) {
      throw new BadRequestException(
        `File size must be between 1 byte and ${preset.maxSizeBytes} bytes for ${input.purpose}`,
      );
    }

    const ext = MIME_TO_EXT[input.contentType] ?? 'bin';
    const objectKey = `raw/${input.purpose.toLowerCase()}/${randomUUID()}.${ext}`;
    const bucket = this.storage.getMediaBucket();
    const uploadUrl = await this.storage.createPresignedPutUrl(
      bucket,
      objectKey,
      input.contentType,
      PRESIGN_EXPIRES_SECONDS,
    );

    return {
      objectKey,
      uploadUrl,
      expiresInSeconds: PRESIGN_EXPIRES_SECONDS,
    };
  }

  async processUploadedMedia(input: ProcessMediaRequest): Promise<ProcessMediaResponse> {
    assertSafeObjectKey(input.rawObjectKey, 'raw/');
    const preset = MEDIA_PRESETS[input.purpose];
    const bucket = this.storage.getMediaBucket();

    const head = await this.storage.headObject(bucket, input.rawObjectKey);
    if (head.contentLength <= 0 || head.contentLength > preset.maxSizeBytes) {
      throw new BadRequestException(
        `Uploaded file size (${head.contentLength} bytes) exceeds limit (${preset.maxSizeBytes} bytes)`,
      );
    }

    const rawBuffer = await this.storage.getObjectBuffer(bucket, input.rawObjectKey);
    const detectedMime = assertValidMagicBytes(rawBuffer, preset.allowedMimeTypes);
    await this.clamAv.scanBuffer(rawBuffer);

    if (input.purpose === MediaPurpose.TRAILER) {
      const ext = MIME_TO_EXT[detectedMime] ?? 'mp4';
      const processedKey = `processed/trailer/${randomUUID()}.${ext}`;

      await this.storage.putObjectBuffer(bucket, processedKey, rawBuffer, detectedMime, {
        contentDisposition: 'inline',
      });
      await this.storage.deleteObject(bucket, input.rawObjectKey);

      return {
        objectKey: processedKey,
        publicUrl: this.storage.buildPublicUrl(bucket, processedKey),
        format: ext,
        sizeBytes: rawBuffer.length,
      };
    }

    const processed = await this.processor.processImage(rawBuffer, input.purpose, input.edits);
    const processedKey = `processed/${input.purpose.toLowerCase()}/${randomUUID()}.${processed.format}`;

    await this.storage.putObjectBuffer(
      bucket,
      processedKey,
      processed.buffer,
      processed.contentType,
      { contentDisposition: 'inline' },
    );
    await this.storage.deleteObject(bucket, input.rawObjectKey);

    return {
      objectKey: processedKey,
      publicUrl: this.storage.buildPublicUrl(bucket, processedKey),
      format: processed.format,
      width: processed.width,
      height: processed.height,
      sizeBytes: processed.sizeBytes,
    };
  }

  async getSignedDownloadUrl(objectKey: string): Promise<SignedMediaUrlResponse> {
    assertSafeObjectKey(objectKey);
    const bucket = this.storage.getMediaBucket();
    await this.storage.headObject(bucket, objectKey);

    const url = await this.storage.createPresignedGetUrl(
      bucket,
      objectKey,
      PRESIGN_EXPIRES_SECONDS,
      'attachment',
    );

    return {
      objectKey,
      url,
      expiresInSeconds: PRESIGN_EXPIRES_SECONDS,
    };
  }

  async deleteMedia(objectKey: string): Promise<{ deleted: true; objectKey: string }> {
    assertSafeObjectKey(objectKey);
    const bucket = this.storage.getMediaBucket();
    await this.storage.deleteObject(bucket, objectKey);
    return { deleted: true, objectKey };
  }
}
