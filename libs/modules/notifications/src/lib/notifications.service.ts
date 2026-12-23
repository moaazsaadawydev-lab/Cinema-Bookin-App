import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  InAppNotificationEvent,
  NOTIFICATION_CHANNELS_BY_TYPE,
  NotificationChannel,
  NotificationDto,
  NotificationListResponse,
  NotificationType,
  SendNotificationPayload,
} from '@cinema/contracts';
import { PrismaService } from '@cinema/database';
import { OutboxService, RABBITMQ_TOPOLOGY } from '@cinema/messaging';
import { Notification, Prisma } from '@prisma/client';
import { EmailSenderService } from './email-sender.service';
import { EmailTemplateService } from './email-template.service';
import { InAppNotificationGateway } from './in-app-notification.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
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
      const meta = this.buildInAppMeta(payload);
      const saved = await this.prisma.notification.create({
        data: {
          userId: payload.userId,
          type: payload.type,
          title: meta.title,
          message: meta.message,
          data: payload.data as Prisma.InputJsonValue,
        },
      });
      const event: InAppNotificationEvent = this.toDto(saved);
      this.inAppGateway.emitToUser(payload.userId, event);
      this.logger.log(
        `Saved & emitted in-app notification ${saved.id} (${payload.type}) to user ${payload.userId}`,
      );
    }
  }

  async listForUser(userId: string): Promise<NotificationListResponse> {
    if (!userId.trim()) {
      throw new BadRequestException('"userId" query parameter is required');
    }

    const [rows, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return {
      items: rows.map((row) => this.toDto(row)),
      unreadCount,
    };
  }

  async markAsRead(id: string): Promise<NotificationDto> {
    const existing = await this.prisma.notification.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Notification "${id}" not found`);
    }

    const updated = await this.prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: existing.readAt ?? new Date(),
      },
    });
    return this.toDto(updated);
  }

  async markAllAsRead(userId: string): Promise<{ updatedCount: number }> {
    if (!userId.trim()) {
      throw new BadRequestException('"userId" query parameter is required');
    }

    const result = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
    return { updatedCount: result.count };
  }

  private toDto(row: Notification): NotificationDto {
    return {
      id: row.id,
      userId: row.userId,
      type: row.type as NotificationType,
      title: row.title,
      message: row.message,
      data: row.data as Record<string, string | number | boolean>,
      isRead: row.isRead,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private buildInAppMeta(payload: SendNotificationPayload): { title: string; message: string } {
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
      title: payload.subject ?? meta.title,
      message: meta.message,
    };
  }
}
