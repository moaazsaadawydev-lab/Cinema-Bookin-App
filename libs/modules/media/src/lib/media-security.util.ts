import { BadRequestException } from '@nestjs/common';

export function detectMimeFromMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF".... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  // MP4: .... "ftyp"
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'video/mp4';
  }

  // WebM / EBML: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return 'video/webm';
  }

  return null;
}

export function assertValidMagicBytes(
  buffer: Buffer,
  allowedMimeTypes: readonly string[],
): string {
  const detected = detectMimeFromMagicBytes(buffer);
  if (!detected || !allowedMimeTypes.includes(detected)) {
    throw new BadRequestException(
      `Invalid or unsupported file content (detected: ${detected ?? 'unknown'})`,
    );
  }
  return detected;
}

export function assertSafeObjectKey(key: string, requiredPrefix?: string): void {
  if (!key || key.startsWith('/') || key.includes('..') || key.includes('\\')) {
    throw new BadRequestException('Invalid media object key');
  }
  if (requiredPrefix && !key.startsWith(requiredPrefix)) {
    throw new BadRequestException(`Object key must start with "${requiredPrefix}"`);
  }
}
