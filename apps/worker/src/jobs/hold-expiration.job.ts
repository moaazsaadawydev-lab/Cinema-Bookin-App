import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

@Injectable()
export class HoldExpirationJob implements OnModuleInit {
  private readonly logger = new Logger(HoldExpirationJob.name);

  onModuleInit(): void {
    this.logger.log('Hold expiration sweep job initialized (Part 5 enables 15s DB cleanup)');
  }
}
