import 'server-only';
import crypto from 'node:crypto';

const keyId = () => process.env.RAZORPAY_KEY_ID;
const keySecret = () => process.env.RAZORPAY_KEY_SECRET;

export const publicKeyId = () => keyId();
const authHeader = () => 'Basic ' + Buffer.from(`${keyId()}:${keySecret()}`).toString('base64');

/** Creates a Razorpay order (amount in paise) using the REST API. */
export async function createRazorpayOrder({ amountPaise, receipt, notes }) {
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authHeader(),
    },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Razorpay order failed: ${data?.error?.description || res.status}`);
  return data;
}

/** The captured payment of a Razorpay order for the full amount, or undefined when it is not paid yet. */
export async function findCapturedPayment(razorpayOrderId, amountPaise) {
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}/payments`, {
    headers: { Authorization: authHeader() },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Razorpay lookup failed: ${data?.error?.description || res.status}`);
  return data.items.find((p) => p.status === 'captured' && p.amount === amountPaise);
}

/** Signature check from Razorpay docs: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifySignature({ orderId, paymentId, signature }) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', keySecret()).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
