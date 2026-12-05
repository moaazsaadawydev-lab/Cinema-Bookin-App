export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
}

export interface CheckoutRequest {
  bookingId: string;
  idempotencyKey: string;
  simulateOutcome?: 'SUCCEED' | 'FAIL';
}

export interface CheckoutResponse {
  paymentId: string;
  bookingId: string;
  status: PaymentStatus;
}
