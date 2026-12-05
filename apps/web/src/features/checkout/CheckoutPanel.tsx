import { Card } from '@cinema/ui';

export function CheckoutPanel({ bookingId }: { bookingId: string }) {
  return (
    <Card title="Checkout">
      <p className="text-sm text-slate-300">
        Booking ID: <span className="font-mono text-white">{bookingId}</span> — Sandbox payment flow
        will be connected in Part 4.
      </p>
    </Card>
  );
}
