export enum MediaPurpose {
  AVATAR = 'AVATAR',
  POSTER = 'POSTER',
  BANNER = 'BANNER',
  THUMBNAIL = 'THUMBNAIL',
  TRAILER = 'TRAILER',
}

export enum MediaOutputFormat {
  WEBP = 'webp',
  JPEG = 'jpeg',
  PNG = 'png',
}

export interface MediaCropOptions {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MediaEditOptions {
  crop?: MediaCropOptions;
  rotate?: 90 | 180 | 270;
  resizeWidth?: number;
  resizeHeight?: number;
  quality?: number;
  format?: MediaOutputFormat;
}

export interface PresignUploadRequest {
  purpose: MediaPurpose;
  contentType: string;
  fileSizeBytes: number;
}

export interface PresignUploadResponse {
  objectKey: string;
  uploadUrl: string;
  expiresInSeconds: number;
}

export interface ProcessMediaRequest {
  rawObjectKey: string;
  purpose: MediaPurpose;
  edits?: MediaEditOptions;
}

export interface ProcessMediaResponse {
  objectKey: string;
  publicUrl: string;
  format: string;
  width?: number;
  height?: number;
  sizeBytes: number;
}

export interface SignedMediaUrlResponse {
  objectKey: string;
  url: string;
  expiresInSeconds: number;
}
