// POST /api/payments/check — asks Razorpay whether an order was paid, and confirms it if so.
// Covers payments that finished while the payment page was closed, interrupted or offline.
import { adminDb } from '@/lib/server/firebaseAdmin';
import { confirmPayment } from '@/lib/server/confirmPayment';
import { handler, HttpError } from '@/lib/server/http';
import { findCapturedPayment } from '@/lib/server/razorpay';

export const POST = handler(async ({ body, caller }) => {
  const orderId = String(body.orderId || 'none');
  const snap = await adminDb.collection('orders').doc(orderId).get();
  if (!snap.exists) throw new HttpError(404, 'Order not found');
  const order = snap.data();
  if (order.userId !== caller.uid) throw new HttpError(403, 'Not your order');
  if (order.paymentStatus === 'paid') return { paid: true };

  const payment = await findCapturedPayment(order.razorpayOrderId, Math.round(order.total * 100));
  if (!payment) return { paid: false };
  await confirmPayment({ orderId, uid: caller.uid, razorpayOrderId: order.razorpayOrderId, paymentId: payment.id });
  return { paid: true };
});
