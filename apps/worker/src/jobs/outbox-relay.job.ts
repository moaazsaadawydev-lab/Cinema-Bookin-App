import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { OutboxService } from '@cinema/messaging';

@Injectable()
export class OutboxRelayJob {
  private readonly logger = new Logger(OutboxRelayJob.name);
  private isPolling = false;

  constructor(private readonly outbox: OutboxService) {}

  @Cron('*/3 * * * * *')
  async pollOutbox(): Promise<void> {
    if (this.isPolling) {
      return;
    }

    this.isPolling = true;
    try {
      const count = await this.outbox.publishPendingBatch(50);
      if (count > 0) {
        this.logger.log(`Published ${count} outbox event(s) to RabbitMQ`);
      }
    } finally {
      this.isPolling = false;
    }
  }
}
