import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { SendTestNotificationDto } from './dto/send-test-notification.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  @Post('test')
  @ApiOperation({ summary: 'Enqueue a test notification into outbox_events (dev/test only)' })
  async enqueueTest(@Body() body: SendTestNotificationDto) {
    if (this.config.get<string>('NODE_ENV') === 'production') {
      throw new ForbiddenException('Test notifications are disabled in production');
    }
    return this.notificationsService.enqueue(body);
  }

  @Get()
  @ApiOperation({ summary: 'List latest notifications and unread count for a user' })
  @ApiQuery({ name: 'userId', required: true })
  listForUser(@Query('userId') userId?: string) {
    if (!userId) {
      throw new BadRequestException('"userId" query parameter is required');
    }
    return this.notificationsService.listForUser(userId);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications for a user as read' })
  @ApiQuery({ name: 'userId', required: true })
  markAllAsRead(@Query('userId') userId?: string) {
    if (!userId) {
      throw new BadRequestException('"userId" query parameter is required');
    }
    return this.notificationsService.markAllAsRead(userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a single notification as read' })
  markAsRead(@Param('id') id: string) {
    return this.notificationsService.markAsRead(id);
  }
}
