import { Injectable } from '@nestjs/common';

@Injectable()
export class OutboxService {
  async enqueue(eventType: string, payload: Record<string, unknown>): Promise<void> {
    void eventType;
    void payload;
    // Part 5 persists OutboxEvent inside PostgreSQL transactions here.
  }
}
