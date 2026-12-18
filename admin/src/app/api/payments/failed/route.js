// POST /api/payments/failed — records a failed attempt so the admin panel shows it.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler } from '@/lib/server/http';

export const POST = handler(async ({ body, caller }) => {
  const ref = adminDb.collection('orders').doc(String(body.orderId || ''));
  const snap = await ref.get();
  if (snap.exists && snap.data().userId === caller.uid && snap.data().paymentStatus !== 'paid') {
    await ref.update({
      paymentStatus: 'failed',
      paymentError: String(body.reason || 'Payment failed').slice(0, 200),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  return { ok: true };
});
