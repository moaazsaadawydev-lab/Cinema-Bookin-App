import { BadRequestException } from '@nestjs/common';
import { assertSafeObjectKey, assertValidMagicBytes, detectMimeFromMagicBytes } from './media-security.util';

describe('media-security.util', () => {
  it('detects PNG, JPEG, WebP, MP4, and WebM magic bytes', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
    const mp4 = Buffer.concat([Buffer.alloc(4), Buffer.from('ftyp'), Buffer.from('isom')]);
    const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);

    expect(detectMimeFromMagicBytes(png)).toBe('image/png');
    expect(detectMimeFromMagicBytes(jpg)).toBe('image/jpeg');
    expect(detectMimeFromMagicBytes(webp)).toBe('image/webp');
    expect(detectMimeFromMagicBytes(mp4)).toBe('video/mp4');
    expect(detectMimeFromMagicBytes(webm)).toBe('video/webm');
  });

  it('rejects disguised executable or text payloads', () => {
    const fakeExe = Buffer.from('MZ\x90\x00This is not an image');
    expect(() =>
      assertValidMagicBytes(fakeExe, ['image/png', 'image/jpeg', 'image/webp']),
    ).toThrow(BadRequestException);
  });

  it('rejects unsafe object keys with path traversal', () => {
    expect(() => assertSafeObjectKey('raw/../secrets.txt', 'raw/')).toThrow(BadRequestException);
    expect(() => assertSafeObjectKey('processed/avatar/1.webp', 'raw/')).toThrow(
      BadRequestException,
    );
    expect(() => assertSafeObjectKey('raw/avatar/1.png', 'raw/')).not.toThrow();
  });
});
