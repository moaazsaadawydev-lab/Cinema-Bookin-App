import { Module } from '@nestjs/common';
import { EmailSenderService } from './email-sender.service';
import { EmailTemplateService } from './email-template.service';
import { InAppNotificationGateway } from './in-app-notification.gateway';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    EmailTemplateService,
    EmailSenderService,
    InAppNotificationGateway,
  ],
  exports: [NotificationsService, InAppNotificationGateway],
})
export class NotificationsModule {}
