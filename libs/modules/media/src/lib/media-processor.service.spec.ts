import { BadRequestException } from '@nestjs/common';
import {
  MediaHeight,
  MediaOutputFormat,
  MediaPurpose,
  MediaWidth,
} from '@cinema/contracts';
import sharp from 'sharp';
import { MediaProcessorService } from './media-processor.service';

describe('MediaProcessorService', () => {
  const processor = new MediaProcessorService();

  async function createTestPng(width = 1200, height = 900): Promise<Buffer> {
    return sharp({
      create: {
        width,
        height,
        channels: 3,
        background: { r: 220, g: 120, b: 40 },
      },
    })
      .png()
      .toBuffer();
  }

  it('produces a 400x400 circular WebP with alpha transparency for AVATAR', async () => {
    const raw = await createTestPng(1200, 900);
    const result = await processor.processImage(raw, MediaPurpose.AVATAR, {
      crop: { left: 100, top: 50, width: 800, height: 800 },
      rotate: 90,
      quality: 80,
    });

    const meta = await sharp(result.buffer).metadata();
    expect(result.width).toBe(MediaWidth.AVATAR);
    expect(result.height).toBe(MediaHeight.AVATAR);
    expect(result.format).toBe(MediaOutputFormat.WEBP);
    expect(meta.hasAlpha).toBe(true);
  });

  it('produces 800x1200 WebP for POSTER and 1920x1080 WebP for BANNER', async () => {
    const raw = await createTestPng(1200, 900);

    const poster = await processor.processImage(raw, MediaPurpose.POSTER);
    expect(poster.width).toBe(MediaWidth.POSTER);
    expect(poster.height).toBe(MediaHeight.POSTER);

    const banner = await processor.processImage(raw, MediaPurpose.BANNER);
    expect(banner.width).toBe(MediaWidth.BANNER);
    expect(banner.height).toBe(MediaHeight.BANNER);
  });

  it('crops before rotating so wide crops do not fail with extract_area', async () => {
    const raw = await createTestPng(800, 400);
    const result = await processor.processImage(raw, MediaPurpose.AVATAR, {
      crop: { left: 100, top: 50, width: 600, height: 300 },
      rotate: 90,
    });

    expect(result.width).toBe(MediaWidth.AVATAR);
    expect(result.height).toBe(MediaHeight.AVATAR);
  });

  it('rejects out-of-bounds crop coordinates', async () => {
    const raw = await createTestPng(500, 500);
    await expect(
      processor.processImage(raw, MediaPurpose.POSTER, {
        crop: { left: 300, top: 0, width: 400, height: 400 },
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects JPEG output for circular AVATAR', async () => {
    const raw = await createTestPng(500, 500);
    await expect(
      processor.processImage(raw, MediaPurpose.AVATAR, {
        format: MediaOutputFormat.JPEG,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
