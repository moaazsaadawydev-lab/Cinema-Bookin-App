import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsPositive, IsString } from 'class-validator';
import { MediaPurpose, PresignUploadRequest } from '@cinema/contracts';

export class PresignUploadDto implements PresignUploadRequest {
  @ApiProperty({ enum: MediaPurpose, example: MediaPurpose.AVATAR })
  @IsEnum(MediaPurpose)
  purpose!: MediaPurpose;

  @ApiProperty({ example: 'image/png' })
  @IsString()
  contentType!: string;

  @ApiProperty({ example: 245760 })
  @IsInt()
  @IsPositive()
  fileSizeBytes!: number;
}
