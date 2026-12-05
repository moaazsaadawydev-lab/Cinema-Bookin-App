import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendBookingConfirmation(bookingId: string): Promise<void> {
    this.logger.log(`Prepared booking confirmation notification for ${bookingId}`);
  }
}
