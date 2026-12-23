import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@cinema/contracts';
import { PrismaService } from '@cinema/database';
import { OutboxService } from '@cinema/messaging';
import { EmailSenderService } from './email-sender.service';
import { EmailTemplateService } from './email-template.service';
import { InAppNotificationGateway } from './in-app-notification.gateway';
import { NotificationsService } from './notifications.service';

function createMockPrisma() {
  const now = new Date('2026-12-23T09:00:00.000Z');
  const savedRow = {
    id: 'notif-1',
    userId: 'user-1',
    type: NotificationType.BOOKING_CONFIRMED,
    title: 'Booking Confirmed',
    message: 'Your tickets for Dune are confirmed!',
    data: { fullName: 'Moaz', movieTitle: 'Dune', bookingId: 'bk-1', seats: 'A1' },
    isRead: false,
    readAt: null as Date | null,
    createdAt: now,
  };

  const prisma = {
    notification: {
      create: jest.fn(async () => savedRow),
      findMany: jest.fn(async () => [savedRow]),
      count: jest.fn(async () => 1),
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) =>
        where.id === 'notif-1' ? savedRow : null,
      ),
      update: jest.fn(async () => ({ ...savedRow, isRead: true, readAt: now })),
      updateMany: jest.fn(async () => ({ count: 2 })),
    },
  };

  return { prisma: prisma as unknown as PrismaService, mock: prisma, savedRow };
}

describe('NotificationsService', () => {
  it('routes EMAIL_VERIFICATION to email only and BOOKING_CONFIRMED to email + DB + in-app', async () => {
    const { prisma, mock } = createMockPrisma();
    const outbox = { enqueue: jest.fn(async () => 'outbox-1') } as unknown as OutboxService;
    const templates = new EmailTemplateService();
    const emailSender = { sendEmail: jest.fn(async () => undefined) } as unknown as EmailSenderService;
    const gateway = { emitToUser: jest.fn() } as unknown as InAppNotificationGateway;

    const service = new NotificationsService(prisma, outbox, templates, emailSender, gateway);

    await service.processNotification({
      type: NotificationType.EMAIL_VERIFICATION,
      email: 'user@cinema.local',
      data: { fullName: 'Moaz', code: '123456' },
    });
    expect(emailSender.sendEmail).toHaveBeenCalledTimes(1);
    expect(mock.notification.create).not.toHaveBeenCalled();
    expect(gateway.emitToUser).not.toHaveBeenCalled();

    await service.processNotification({
      type: NotificationType.BOOKING_CONFIRMED,
      userId: 'user-1',
      email: 'user@cinema.local',
      data: { fullName: 'Moaz', movieTitle: 'Dune', bookingId: 'bk-1', seats: 'A1' },
    });
    expect(emailSender.sendEmail).toHaveBeenCalledTimes(2);
    expect(mock.notification.create).toHaveBeenCalledTimes(1);
    expect(gateway.emitToUser).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        id: 'notif-1',
        userId: 'user-1',
        isRead: false,
        readAt: null,
      }),
    );
  });

  it('lists notifications and marks single/all notifications as read', async () => {
    const { prisma } = createMockPrisma();
    const service = new NotificationsService(
      prisma,
      {} as OutboxService,
      new EmailTemplateService(),
      {} as EmailSenderService,
      {} as InAppNotificationGateway,
    );

    const list = await service.listForUser('user-1');
    expect(list.unreadCount).toBe(1);
    expect(list.items[0].id).toBe('notif-1');

    const updated = await service.markAsRead('notif-1');
    expect(updated.isRead).toBe(true);
    expect(updated.readAt).toBeTruthy();

    await expect(service.markAsRead('missing-id')).rejects.toThrow(NotFoundException);

    const bulk = await service.markAllAsRead('user-1');
    expect(bulk).toEqual({ updatedCount: 2 });
  });

  it('validates missing email or userId when enqueuing', async () => {
    const { prisma } = createMockPrisma();
    const outbox = { enqueue: jest.fn() } as unknown as OutboxService;
    const service = new NotificationsService(
      prisma,
      outbox,
      new EmailTemplateService(),
      {} as EmailSenderService,
      {} as InAppNotificationGateway,
    );

    await expect(
      service.enqueue({
        type: NotificationType.EMAIL_VERIFICATION,
        data: { code: '123456' },
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.enqueue({
        type: NotificationType.SEAT_HOLD_EXPIRING,
        data: {},
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
