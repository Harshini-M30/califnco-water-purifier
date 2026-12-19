// POST /api/payments/verify — checks the Razorpay signature returned to the app, then confirms the order.
import { confirmPayment } from '@/lib/server/confirmPayment';
import { handler, HttpError } from '@/lib/server/http';
import { verifySignature } from '@/lib/server/razorpay';

export const POST = handler(async ({ body, caller }) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  const orderId = String(body.orderId || 'none');
  const valid = verifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
  if (!valid) throw new HttpError(400, 'Payment signature mismatch');
  await confirmPayment({ orderId, uid: caller.uid, razorpayOrderId: razorpay_order_id, paymentId: razorpay_payment_id });
  return { ok: true, orderId };
});
