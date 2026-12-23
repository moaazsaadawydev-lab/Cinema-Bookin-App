import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsObject, IsOptional, IsString } from 'class-validator';
import { NotificationType, SendNotificationPayload } from '@cinema/contracts';

export class SendTestNotificationDto implements SendNotificationPayload {
  @ApiProperty({ enum: NotificationType, example: NotificationType.EMAIL_VERIFICATION })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiPropertyOptional({ example: 'user-123' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: 'guest@cinema.local' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'Verify your Cinema email' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty({ example: { fullName: 'Moaz', code: '482910', expiresInMinutes: 15 } })
  @IsObject()
  data!: Record<string, string | number | boolean>;
}
