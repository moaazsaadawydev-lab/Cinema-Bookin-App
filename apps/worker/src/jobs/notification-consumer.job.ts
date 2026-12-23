import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SendNotificationPayload } from '@cinema/contracts';
import { RABBITMQ_TOPOLOGY, RabbitMqService } from '@cinema/messaging';
import { NotificationsService } from '@cinema/module-notifications';

@Injectable()
export class NotificationConsumerJob implements OnModuleInit {
  private readonly logger = new Logger(NotificationConsumerJob.name);

  constructor(
    private readonly rabbitMq: RabbitMqService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.rabbitMq.consume<SendNotificationPayload>(
        RABBITMQ_TOPOLOGY.queues.notificationsDispatch,
        async (payload) => {
          await this.notificationsService.processNotification(payload);
        },
        {
          retryQueue: RABBITMQ_TOPOLOGY.queues.notificationsDispatchRetry,
          maxRetries: RABBITMQ_TOPOLOGY.maxRetries,
        },
      );
      this.logger.log(
        `Notification consumer listening on queue "${RABBITMQ_TOPOLOGY.queues.notificationsDispatch}"`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Notification consumer deferred (RabbitMQ may be offline): ${message}`);
    }
  }
}
