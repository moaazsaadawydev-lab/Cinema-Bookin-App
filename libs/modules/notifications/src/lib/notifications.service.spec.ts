import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { NotificationType } from '@cinema/contracts';
import { OutboxService } from '@cinema/messaging';
import { EmailSenderService } from './email-sender.service';
import { EmailTemplateService } from './email-template.service';
import { InAppNotificationGateway } from './in-app-notification.gateway';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  it('routes EMAIL_VERIFICATION to email only and BOOKING_CONFIRMED to both email and in-app', async () => {
    const outbox = { enqueue: jest.fn(async () => 'outbox-1') } as unknown as OutboxService;
    const templates = new EmailTemplateService();
    const emailSender = { sendEmail: jest.fn(async () => undefined) } as unknown as EmailSenderService;
    const gateway = { emitToUser: jest.fn() } as unknown as InAppNotificationGateway;

    const service = new NotificationsService(outbox, templates, emailSender, gateway);

    await service.processNotification({
      type: NotificationType.EMAIL_VERIFICATION,
      email: 'user@cinema.local',
      data: { fullName: 'Moaz', code: '123456' },
    });
    expect(emailSender.sendEmail).toHaveBeenCalledTimes(1);
    expect(gateway.emitToUser).not.toHaveBeenCalled();

    await service.processNotification({
      type: NotificationType.BOOKING_CONFIRMED,
      userId: 'user-1',
      email: 'user@cinema.local',
      data: { fullName: 'Moaz', movieTitle: 'Dune', bookingId: 'bk-1', seats: 'A1' },
    });
    expect(emailSender.sendEmail).toHaveBeenCalledTimes(2);
    expect(gateway.emitToUser).toHaveBeenCalledTimes(1);
  });

  it('validates missing email or userId when enqueuing', async () => {
    const outbox = { enqueue: jest.fn() } as unknown as OutboxService;
    const service = new NotificationsService(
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
