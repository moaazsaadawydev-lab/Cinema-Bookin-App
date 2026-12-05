import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MediaCropOptions,
  MediaEditOptions,
  MediaOutputFormat,
  MediaPurpose,
  ProcessMediaRequest,
} from '@cinema/contracts';

export class MediaCropDto implements MediaCropOptions {
  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  left!: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  top!: number;

  @ApiProperty({ example: 400 })
  @IsInt()
  @IsPositive()
  width!: number;

  @ApiProperty({ example: 400 })
  @IsInt()
  @IsPositive()
  height!: number;
}

export class MediaEditOptionsDto implements MediaEditOptions {
  @ApiPropertyOptional({ type: MediaCropDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MediaCropDto)
  crop?: MediaCropDto;

  @ApiPropertyOptional({ enum: [90, 180, 270], example: 90 })
  @IsOptional()
  @IsIn([90, 180, 270])
  rotate?: 90 | 180 | 270;

  @ApiPropertyOptional({ example: 400 })
  @IsOptional()
  @IsInt()
  @Min(16)
  @Max(4096)
  resizeWidth?: number;

  @ApiPropertyOptional({ example: 400 })
  @IsOptional()
  @IsInt()
  @Min(16)
  @Max(4096)
  resizeHeight?: number;

  @ApiPropertyOptional({ example: 82 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100)
  quality?: number;

  @ApiPropertyOptional({ enum: MediaOutputFormat, example: MediaOutputFormat.WEBP })
  @IsOptional()
  @IsEnum(MediaOutputFormat)
  format?: MediaOutputFormat;
}

export class ProcessMediaDto implements ProcessMediaRequest {
  @ApiProperty({ example: 'raw/avatar/123e4567-e89b-12d3-a456-426614174000.png' })
  @IsString()
  rawObjectKey!: string;

  @ApiProperty({ enum: MediaPurpose, example: MediaPurpose.AVATAR })
  @IsEnum(MediaPurpose)
  purpose!: MediaPurpose;

  @ApiPropertyOptional({ type: MediaEditOptionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MediaEditOptionsDto)
  edits?: MediaEditOptionsDto;
}
