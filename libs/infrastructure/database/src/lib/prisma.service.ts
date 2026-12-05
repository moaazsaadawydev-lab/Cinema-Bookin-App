import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private connected = false;

  async onModuleInit(): Promise<void> {
    // Part 2 connects PrismaClient to PostgreSQL here.
    this.connected = true;
  }

  async onModuleDestroy(): Promise<void> {
    this.connected = false;
  }

  isReady(): boolean {
    return this.connected;
  }
}
