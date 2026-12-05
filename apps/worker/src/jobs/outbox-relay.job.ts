import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

@Injectable()
export class OutboxRelayJob implements OnModuleInit {
  private readonly logger = new Logger(OutboxRelayJob.name);

  onModuleInit(): void {
    this.logger.log('Outbox relay job initialized (Part 5 enables RabbitMQ publishing)');
  }
}
