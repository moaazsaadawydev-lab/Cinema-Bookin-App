import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { NotificationsService } from '@cinema/module-notifications';

@Injectable()
export class NotificationConsumerJob implements OnModuleInit {
  private readonly logger = new Logger(NotificationConsumerJob.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  onModuleInit(): void {
    void this.notificationsService;
    this.logger.log('Notification consumer initialized');
  }
}
