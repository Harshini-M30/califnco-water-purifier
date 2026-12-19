// Smoke test for the DEPLOYED backend. Every API route must load and answer correctly on Vercel.
// It never completes a payment, so it sends no SMS or email. Cleans up everything it creates.
// Usage: node live-check.js   (or API=https://... node live-check.js)
import crypto from 'node:crypto';
import { auth, db, env } from './lib.js';

const API = process.env.API || 'https://califnco-admin-harshini.vercel.app';
const KEY = env.EXPO_PUBLIC_FIREBASE_API_KEY;
const address = { house: '12 Test Street', area: 'Saidapet, Chennai', city: 'Chennai', state: 'Tamil Nadu', pincode: '600015', lat: 13.0213, lng: 80.2231 };
let fail = 0;
const check = (ok, label, detail = '') => {
  if (!ok) fail++;
  console.log(`${ok ? '✓' : '✗'} ${label}${ok ? '' : ` → ${detail}`}`);
};

async function call(path, body, token) {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const expect = (r, status, label) => check(r.status === status, label, `${r.status} ${JSON.stringify(r.body)}`);

let uid, order, adminUid;
try {
  const user = await auth.createUser({ email: `live-check-${Date.now()}@example.com`, password: crypto.randomBytes(12).toString('hex') });
  uid = user.uid;
  await db.collection('users').doc(uid).set({ uid, email: user.email, name: 'Live Check', phone: '9000000001', role: 'customer', createdAt: new Date() });
  const custom = await auth.createCustomToken(uid);
  const signIn = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  const token = (await signIn.json()).idToken;

  expect(await call('/api/orders', {}), 401, 'orders: rejects signed-out request');
  const product = (await db.collection('products').where('isActive', '==', true).limit(1).get()).docs[0];
  order = await call('/api/orders', { items: [{ productId: product.id, qty: 1 }], address, phone: '9000000001' }, token);
  check(order.status === 200 && order.body.razorpayOrderId?.startsWith('order_'), `orders: creates Razorpay order ${order.body.orderId}`, `${order.status} ${JSON.stringify(order.body)}`);
  expect(
    await call('/api/payments/verify', { orderId: order.body.orderId, razorpay_order_id: order.body.razorpayOrderId, razorpay_payment_id: 'pay_fake', razorpay_signature: 'bad' }, token),
    400,
    'payments/verify: rejects forged signature',
  );
  const unpaid = await call('/api/payments/check', { orderId: order.body.orderId }, token);
  check(unpaid.status === 200 && unpaid.body.paid === false, 'payments/check: an unpaid order stays unpaid', JSON.stringify(unpaid));
  expect(await call('/api/service', {}, token), 400, 'service: validates the booking');
  for (const p of ['orders/status', 'dealers/decision', 'service/update']) {
    expect(await call(`/api/admin/${p}`, {}, token), 403, `admin/${p}: blocks customers`);
  }
  expect(await call('/api/auth/register-admin', { accessCode: 'WRONG' }), 403, 'register-admin: rejects a wrong access code');
  const email = `live-admin-${Date.now()}@example.com`;
  const made = await call('/api/auth/register-admin', { accessCode: env.ADMIN_SIGNUP_CODE, name: 'Live Admin', email, phone: '9000000002', password: crypto.randomBytes(12).toString('hex') });
  expect(made, 200, 'register-admin: accepts the correct access code');
  adminUid = (await auth.getUserByEmail(email).catch(() => null))?.uid;
  check((await db.collection('users').doc(adminUid || 'none').get()).data()?.role === 'admin', 'register-admin: profile has the admin role');
} catch (e) {
  fail++;
  console.error('✗ crashed:', e);
} finally {
  if (order?.body.orderId) {
    await db.collection('orders').doc(order.body.orderId).delete();
    await db.collection('payments').doc(order.body.razorpayOrderId).delete();
  }
  for (const id of [uid, adminUid].filter(Boolean)) {
    await db.collection('users').doc(id).delete();
    await auth.deleteUser(id);
  }
  console.log(fail ? `\n${fail} failed` : '\nAll live checks passed', '(test data cleaned up)');
  process.exit(fail ? 1 : 0);
}
