// End-to-end backend test: customer order + Razorpay signature verification + admin status update,
// dealer pending/approval + bulk pricing, service booking. Cleans up everything it creates.
// Usage: API=http://localhost:3005 node e2e-test.js   (run the API with SMS/email disabled)
import crypto from 'node:crypto';
import { auth, db, env } from './lib.js';

const API = process.env.API || 'http://localhost:3000';
const KEY = env.EXPO_PUBLIC_FIREBASE_API_KEY;
const PRODUCT = 'e2e-test-product';
const created = { users: [], docs: [] };
let pass = 0;
let fail = 0;
const check = (cond, label) => {
  cond ? pass++ : fail++;
  console.log(`${cond ? '✓' : '✗'} ${label}`);
};

async function idToken(uid) {
  const custom = await auth.createCustomToken(uid);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await r.json()).idToken;
}

async function call(path, token, body) {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}

async function makeUser(email, profile) {
  const u = await auth.createUser({ email, password: crypto.randomBytes(8).toString('hex') });
  created.users.push(u.uid);
  await db.collection('users').doc(u.uid).set({ uid: u.uid, email, ...profile, createdAt: new Date() });
  return u.uid;
}

const address = { house: '12 Test Street', area: 'Saidapet, Chennai', city: 'Chennai', state: 'Tamil Nadu', pincode: '600015', lat: 13.0213, lng: 80.2231 };
const sign = (o, p) => crypto.createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(`${o}|${p}`).digest('hex');

try {
  await db.collection('products').doc(PRODUCT).set({ name: 'E2E Test Purifier', category: 'Test', price: 1000, wholesalePrice: 700, mrp: 1300, minDealerQty: 5, stock: 50, isActive: true, imageUrl: '', sortOrder: 9999 });

  // ---- customer order ----
  const cust = await makeUser(`e2e-cust-${Date.now()}@example.com`, { name: 'E2E Customer', phone: '9000000001', role: 'customer', referredBy: 'FRND1234' });
  const ct = await idToken(cust);
  const bad = await call('/api/orders', ct, { items: [{ productId: PRODUCT, qty: 1 }], address: { ...address, lat: 'x' }, phone: '9000000001' });
  check(bad.status === 400, 'rejects order without map location');

  const order = await call('/api/orders', ct, { items: [{ productId: PRODUCT, qty: 2 }], address, phone: '9000000001' });
  check(order.status === 200 && order.body.razorpayOrderId?.startsWith('order_'), `creates Razorpay order (${order.body.orderId})`);
  // 2 x 1000 = 2000, free delivery (>=999), referral −100 = 1900 → 190000 paise
  check(order.body.amount === 190000, `server-side price incl. referral discount = ₹${order.body.amount / 100}`);
  const oid = order.body.orderId;
  created.docs.push(['orders', oid], ['payments', order.body.razorpayOrderId]);

  const forged = await call('/api/payments/verify', ct, { orderId: oid, razorpay_order_id: order.body.razorpayOrderId, razorpay_payment_id: 'pay_fake', razorpay_signature: 'deadbeef' });
  check(forged.status === 400, 'rejects forged payment signature');

  const payId = 'pay_E2E' + Date.now();
  const ok = await call('/api/payments/verify', ct, { orderId: oid, razorpay_order_id: order.body.razorpayOrderId, razorpay_payment_id: payId, razorpay_signature: sign(order.body.razorpayOrderId, payId) });
  check(ok.status === 200, 'accepts valid payment signature');
  const o = (await db.collection('orders').doc(oid).get()).data();
  check(o.paymentStatus === 'paid' && o.razorpayPaymentId === payId, 'order marked paid in Firestore');
  check((await db.collection('products').doc(PRODUCT).get()).data().stock === 48, 'stock reduced by 2');
  check((await db.collection('users').doc(cust).get()).data().referralUsed === true, 'referral marked used');
  const notes = await db.collection('notifications').where('userId', '==', cust).get();
  check(notes.size >= 1, 'in-app notification created');
  notes.docs.forEach((d) => created.docs.push(['notifications', d.id]));

  // ---- admin ----
  const adminUser = await auth.getUserByEmail(env.ADMIN_EMAIL);
  const at = await idToken(adminUser.uid);
  const denied = await call('/api/admin/orders/status', ct, { orderId: oid, status: 'shipped' });
  check(denied.status === 403, 'customer cannot call admin API');
  const st = await call('/api/admin/orders/status', at, { orderId: oid, status: 'confirmed' });
  check(st.status === 200 && (await db.collection('orders').doc(oid).get()).data().orderStatus === 'confirmed', 'admin confirms order');

  // ---- dealer ----
  const dealer = await makeUser(`e2e-dealer-${Date.now()}@example.com`, { name: 'E2E Dealer', phone: '9000000002', role: 'dealer', dealerStatus: 'pending', businessName: 'E2E Traders' });
  await db.collection('dealers').doc(dealer).set({ uid: dealer, name: 'E2E Dealer', businessName: 'E2E Traders', email: 'x', phone: '9000000002', city: 'Chennai', state: 'TN', status: 'pending', isActive: false, createdAt: new Date() });
  created.docs.push(['dealers', dealer]);
  const dt = await idToken(dealer);
  const pend = await call('/api/orders', dt, { items: [{ productId: PRODUCT, qty: 5 }], address, phone: '9000000002' });
  check(pend.status === 403, 'pending dealer cannot order');
  const appr = await call('/api/admin/dealers/decision', at, { uid: dealer, decision: 'approved' });
  check(appr.status === 200 && (await db.collection('users').doc(dealer).get()).data().dealerStatus === 'approved', 'admin approves dealer');
  const small = await call('/api/orders', dt, { items: [{ productId: PRODUCT, qty: 2 }], address, phone: '9000000002' });
  check(small.status === 400, 'dealer minimum bulk quantity enforced');
  const bulk = await call('/api/orders', dt, { items: [{ productId: PRODUCT, qty: 10 }], address, phone: '9000000002' });
  check(bulk.status === 200 && bulk.body.amount === 700000, `dealer gets wholesale price (10 × ₹700 = ₹${bulk.body.amount / 100})`);
  created.docs.push(['orders', bulk.body.orderId], ['payments', bulk.body.razorpayOrderId]);

  // ---- service ----
  const sv = await call('/api/service', ct, { serviceType: 'Repair', date: '2026-12-25', slot: '9 AM – 12 PM', address: 'Test address' });
  check(sv.status === 200, 'service booking created');
  created.docs.push(['serviceBookings', sv.body.id]);
  const sa = await call('/api/admin/service/update', at, { id: sv.body.id, status: 'assigned', technician: 'Ravi Kumar' });
  check(sa.status === 200, 'admin assigns technician');
} catch (e) {
  fail++;
  console.error('✗ crashed:', e);
} finally {
  for (const uid of created.users) {
    const n = await db.collection('notifications').where('userId', '==', uid).get();
    await Promise.all(n.docs.map((d) => d.ref.delete()));
    await db.collection('users').doc(uid).delete();
    await auth.deleteUser(uid).catch(() => {});
  }
  for (const [c, id] of created.docs) if (id) await db.collection(c).doc(id).delete().catch(() => {});
  await db.collection('products').doc(PRODUCT).delete();
  console.log(`\n${pass} passed, ${fail} failed (test data cleaned up)`);
  process.exit(fail ? 1 : 0);
}
