import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  InAppNotificationEvent,
  NOTIFICATION_CHANNELS_BY_TYPE,
  NotificationChannel,
  NotificationType,
  SendNotificationPayload,
} from '@cinema/contracts';
import { OutboxService, RABBITMQ_TOPOLOGY } from '@cinema/messaging';
import { Prisma } from '@prisma/client';
import { EmailSenderService } from './email-sender.service';
import { EmailTemplateService } from './email-template.service';
import { InAppNotificationGateway } from './in-app-notification.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly outbox: OutboxService,
    private readonly templates: EmailTemplateService,
    private readonly emailSender: EmailSenderService,
    private readonly inAppGateway: InAppNotificationGateway,
  ) {}

  async enqueue(
    payload: SendNotificationPayload,
    tx?: Prisma.TransactionClient,
  ): Promise<{ outboxEventId: string }> {
    const channels = NOTIFICATION_CHANNELS_BY_TYPE[payload.type];

    if (channels.includes(NotificationChannel.EMAIL) && !payload.email) {
      throw new BadRequestException(`"email" is required for ${payload.type}`);
    }
    if (channels.includes(NotificationChannel.IN_APP) && !payload.userId) {
      throw new BadRequestException(`"userId" is required for ${payload.type}`);
    }

    const outboxEventId = await this.outbox.enqueue(
      RABBITMQ_TOPOLOGY.routingKeys.notificationDispatch,
      payload as unknown as Record<string, unknown>,
      tx,
    );

    return { outboxEventId };
  }

  async processNotification(payload: SendNotificationPayload): Promise<void> {
    const channels = NOTIFICATION_CHANNELS_BY_TYPE[payload.type];

    if (channels.includes(NotificationChannel.EMAIL) && payload.email) {
      const rendered = this.templates.render(payload.type, payload.data, payload.subject);
      await this.emailSender.sendEmail({
        to: payload.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });
    }

    if (channels.includes(NotificationChannel.IN_APP) && payload.userId) {
      const event = this.buildInAppEvent(payload);
      this.inAppGateway.emitToUser(payload.userId, event);
      this.logger.log(`Emitted in-app notification (${payload.type}) to user ${payload.userId}`);
    }
  }

  private buildInAppEvent(payload: SendNotificationPayload): InAppNotificationEvent {
    const messageByType: Record<NotificationType, { title: string; message: string }> = {
      [NotificationType.EMAIL_VERIFICATION]: {
        title: 'Verify Email',
        message: 'Check your email for your verification code.',
      },
      [NotificationType.PASSWORD_RESET]: {
        title: 'Password Reset',
        message: 'Check your email for your password reset code.',
      },
      [NotificationType.SECURITY_ALERT]: {
        title: 'Security Alert',
        message: String(payload.data['alertMessage'] ?? 'Security update on your account.'),
      },
      [NotificationType.BOOKING_CONFIRMED]: {
        title: 'Booking Confirmed',
        message: `Your tickets for ${String(payload.data['movieTitle'] ?? 'your movie')} are confirmed!`,
      },
      [NotificationType.SEAT_HOLD_EXPIRING]: {
        title: 'Seat Hold Expiring',
        message: 'Complete checkout soon before your held seats are released.',
      },
    };

    const meta = messageByType[payload.type];
    return {
      type: payload.type,
      title: payload.subject ?? meta.title,
      message: meta.message,
      data: payload.data,
      createdAt: new Date().toISOString(),
    };
  }
}
