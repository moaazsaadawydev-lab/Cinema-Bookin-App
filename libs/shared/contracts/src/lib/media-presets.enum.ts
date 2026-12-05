/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
import { MediaOutputFormat, MediaPurpose } from './media.contract';

export enum MediaShape {
  CIRCLE = 'CIRCLE',
  RECTANGLE = 'RECTANGLE',
}

export enum MediaWidth {
  AVATAR = 400,
  POSTER = 800,
  BANNER = 1920,
  THUMBNAIL = 600,
}

export enum MediaHeight {
  AVATAR = 400,
  POSTER = 1200,
  BANNER = 1080,
  THUMBNAIL = 400,
}

export enum MediaAspectRatio {
  SQUARE = '1:1',
  POSTER_2_3 = '2:3',
  WIDESCREEN_16_9 = '16:9',
  CARD_3_2 = '3:2',
}

export enum MediaMaxSizeBytes {
  AVATAR = 5 * 1024 * 1024, // 5 MB
  POSTER = 10 * 1024 * 1024, // 10 MB
  BANNER = 15 * 1024 * 1024, // 15 MB
  THUMBNAIL = 5 * 1024 * 1024, // 5 MB
  TRAILER = 200 * 1024 * 1024, // 200 MB
}

export enum MediaDefaultQuality {
  AVATAR = 82,
  POSTER = 85,
  BANNER = 82,
  THUMBNAIL = 80,
}

export interface MediaPresetSpec {
  purpose: MediaPurpose;
  width?: MediaWidth;
  height?: MediaHeight;
  aspectRatio?: MediaAspectRatio;
  shape?: MediaShape;
  defaultFormat?: MediaOutputFormat;
  defaultQuality?: MediaDefaultQuality;
  maxSizeBytes: MediaMaxSizeBytes;
  allowedMimeTypes: readonly string[];
}

export const MEDIA_PRESETS: Record<MediaPurpose, MediaPresetSpec> = {
  [MediaPurpose.AVATAR]: {
    purpose: MediaPurpose.AVATAR,
    width: MediaWidth.AVATAR,
    height: MediaHeight.AVATAR,
    aspectRatio: MediaAspectRatio.SQUARE,
    shape: MediaShape.CIRCLE,
    defaultFormat: MediaOutputFormat.WEBP,
    defaultQuality: MediaDefaultQuality.AVATAR,
    maxSizeBytes: MediaMaxSizeBytes.AVATAR,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  [MediaPurpose.POSTER]: {
    purpose: MediaPurpose.POSTER,
    width: MediaWidth.POSTER,
    height: MediaHeight.POSTER,
    aspectRatio: MediaAspectRatio.POSTER_2_3,
    shape: MediaShape.RECTANGLE,
    defaultFormat: MediaOutputFormat.WEBP,
    defaultQuality: MediaDefaultQuality.POSTER,
    maxSizeBytes: MediaMaxSizeBytes.POSTER,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  [MediaPurpose.BANNER]: {
    purpose: MediaPurpose.BANNER,
    width: MediaWidth.BANNER,
    height: MediaHeight.BANNER,
    aspectRatio: MediaAspectRatio.WIDESCREEN_16_9,
    shape: MediaShape.RECTANGLE,
    defaultFormat: MediaOutputFormat.WEBP,
    defaultQuality: MediaDefaultQuality.BANNER,
    maxSizeBytes: MediaMaxSizeBytes.BANNER,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  [MediaPurpose.THUMBNAIL]: {
    purpose: MediaPurpose.THUMBNAIL,
    width: MediaWidth.THUMBNAIL,
    height: MediaHeight.THUMBNAIL,
    aspectRatio: MediaAspectRatio.CARD_3_2,
    shape: MediaShape.RECTANGLE,
    defaultFormat: MediaOutputFormat.WEBP,
    defaultQuality: MediaDefaultQuality.THUMBNAIL,
    maxSizeBytes: MediaMaxSizeBytes.THUMBNAIL,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  [MediaPurpose.TRAILER]: {
    purpose: MediaPurpose.TRAILER,
    maxSizeBytes: MediaMaxSizeBytes.TRAILER,
    allowedMimeTypes: ['video/mp4', 'video/webm'],
  },
};
