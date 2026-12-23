import { shouldRetryMessage } from './rabbitmq.service';
import { RABBITMQ_TOPOLOGY } from './topology';

describe('RabbitMQ retry policy', () => {
  it('retries up to maxRetries (3) before dead-lettering to cinema.dlq', () => {
    expect(RABBITMQ_TOPOLOGY.maxRetries).toBe(3);
    expect(RABBITMQ_TOPOLOGY.retryTtlMs).toBe(5000);

    expect(shouldRetryMessage(0, 3)).toBe(true);
    expect(shouldRetryMessage(1, 3)).toBe(true);
    expect(shouldRetryMessage(2, 3)).toBe(true);
    expect(shouldRetryMessage(3, 3)).toBe(false);
    expect(shouldRetryMessage(4, 3)).toBe(false);
  });
});
