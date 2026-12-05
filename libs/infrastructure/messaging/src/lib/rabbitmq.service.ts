import { Injectable } from '@nestjs/common';

@Injectable()
export class RabbitMqService {
  async publish(routingKey: string, payload: unknown): Promise<void> {
    void routingKey;
    void payload;
    // Part 2 & 5 connect amqplib channel and publish durable messages here.
  }
}
