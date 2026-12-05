import { BadRequestException, Injectable } from '@nestjs/common';
import {
  MEDIA_PRESETS,
  MediaEditOptions,
  MediaOutputFormat,
  MediaPurpose,
  MediaShape,
} from '@cinema/contracts';
import sharp, { OutputInfo } from 'sharp';

const MAX_INPUT_PIXELS = 25_000_000;

export interface ProcessedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
  sizeBytes: number;
  format: MediaOutputFormat;
  contentType: string;
}

@Injectable()
export class MediaProcessorService {
  async processImage(
    inputBuffer: Buffer,
    purpose: MediaPurpose,
    options?: MediaEditOptions,
  ): Promise<ProcessedImageResult> {
    const preset = MEDIA_PRESETS[purpose];
    if (!preset.width || !preset.height) {
      throw new BadRequestException(`Purpose "${purpose}" is not an image preset`);
    }

    const format = options?.format ?? preset.defaultFormat ?? MediaOutputFormat.WEBP;
    const quality = options?.quality ?? preset.defaultQuality ?? 82;

    if (preset.shape === MediaShape.CIRCLE && format === MediaOutputFormat.JPEG) {
      throw new BadRequestException('Circular profile photos require webp or png format');
    }

    let orientedBuffer: Buffer;
    let orientedInfo: OutputInfo;
    try {
      const oriented = await sharp(inputBuffer, {
        limitInputPixels: MAX_INPUT_PIXELS,
        failOn: 'error',
      })
        .rotate()
        .toBuffer({ resolveWithObject: true });
      orientedBuffer = oriented.data;
      orientedInfo = oriented.info;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid image data';
      throw new BadRequestException(`Unable to decode image: ${message}`);
    }

    let workingBuffer = orientedBuffer;

    if (options?.crop) {
      const { left, top, width, height } = options.crop;
      if (
        width <= 0 ||
        height <= 0 ||
        left < 0 ||
        top < 0 ||
        left + width > orientedInfo.width ||
        top + height > orientedInfo.height
      ) {
        throw new BadRequestException(
          `Crop area (${left},${top},${width}x${height}) exceeds image bounds (${orientedInfo.width}x${orientedInfo.height})`,
        );
      }
      // Run extract in its own pass so sharp does not reorder rotate() before extract().
      workingBuffer = await sharp(workingBuffer, {
        limitInputPixels: MAX_INPUT_PIXELS,
        failOn: 'error',
      })
        .extract({ left, top, width, height })
        .toBuffer();
    }

    let pipeline = sharp(workingBuffer, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: 'error',
    });

    if (options?.rotate) {
      pipeline = pipeline.rotate(options.rotate);
    }

    const targetWidth = options?.resizeWidth ?? preset.width;
    const targetHeight = options?.resizeHeight ?? preset.height;

    pipeline = pipeline.resize(targetWidth, targetHeight, {
      fit: 'cover',
      position: 'centre',
    });

    if (preset.shape === MediaShape.CIRCLE) {
      const radius = Math.min(targetWidth, targetHeight) / 2;
      const circleSvg = Buffer.from(
        `<svg width="${targetWidth}" height="${targetHeight}" xmlns="http://www.w3.org/2000/svg"><circle cx="${targetWidth / 2}" cy="${targetHeight / 2}" r="${radius}" fill="#ffffff"/></svg>`,
      );
      pipeline = pipeline.ensureAlpha().composite([{ input: circleSvg, blend: 'dest-in' }]);
    }

    switch (format) {
      case MediaOutputFormat.JPEG:
        pipeline = pipeline.jpeg({ quality, mozjpeg: true });
        break;
      case MediaOutputFormat.PNG:
        pipeline = pipeline.png({ compressionLevel: 9 });
        break;
      case MediaOutputFormat.WEBP:
      default:
        pipeline = pipeline.webp({ quality });
        break;
    }

    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      width: info.width,
      height: info.height,
      sizeBytes: data.length,
      format,
      contentType: `image/${format}`,
    };
  }
}
