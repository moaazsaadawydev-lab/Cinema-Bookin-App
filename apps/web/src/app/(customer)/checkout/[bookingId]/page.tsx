import { CheckoutPanel } from '@/features/checkout/CheckoutPanel';

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return (
    <main className="mx-auto max-w-3xl p-6">
      <CheckoutPanel bookingId={bookingId} />
    </main>
  );
}
