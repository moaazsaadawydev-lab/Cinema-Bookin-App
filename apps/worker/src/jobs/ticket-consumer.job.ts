import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { TicketingService } from '@cinema/module-ticketing';

@Injectable()
export class TicketConsumerJob implements OnModuleInit {
  private readonly logger = new Logger(TicketConsumerJob.name);

  constructor(private readonly ticketingService: TicketingService) {}

  onModuleInit(): void {
    void this.ticketingService;
    this.logger.log('Ticket QR consumer initialized (Part 5 generates QR PNGs to MinIO)');
  }
}
