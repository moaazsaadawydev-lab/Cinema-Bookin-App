import { Global, Module } from '@nestjs/common';
import { RabbitMqService } from './rabbitmq.service';
import { OutboxService } from './outbox.service';

@Global()
@Module({
  providers: [RabbitMqService, OutboxService],
  exports: [RabbitMqService, OutboxService],
})
export class MessagingModule {}
