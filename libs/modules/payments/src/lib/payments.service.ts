import { Injectable } from '@nestjs/common';
import { CheckoutRequest, CheckoutResponse, PaymentStatus } from '@cinema/contracts';

@Injectable()
export class PaymentsService {
  checkout(input: CheckoutRequest): CheckoutResponse {
    return {
      paymentId: 'sandbox-pending-part-4',
      bookingId: input.bookingId,
      status: input.simulateOutcome === 'FAIL' ? PaymentStatus.FAILED : PaymentStatus.SUCCEEDED,
    };
  }
}
