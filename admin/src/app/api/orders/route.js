// POST /api/orders — prices the cart on the server, creates the Firestore order (payment pending)
// and the matching Razorpay order. The order document ID is the human-readable order number.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError, requireString } from '@/lib/server/http';
import { priceCart } from '@/lib/server/pricing';
import { createRazorpayOrder, publicKeyId } from '@/lib/server/razorpay';

async function newOrderNumber() {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000); // IST
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '');
  for (let i = 0; i < 5; i++) {
    const id = `CAL-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!(await adminDb.collection('orders').doc(id).get()).exists) return id;
  }
  throw new Error('Could not allocate order number');
}

export const POST = handler(async ({ body, caller }) => {
  const { profile, uid } = caller;
  if (profile.role === 'admin') throw new HttpError(403, 'Admins cannot place orders');
  if (profile.role === 'dealer' && profile.dealerStatus !== 'approved') throw new HttpError(403, 'Dealer account not approved yet');

  const a = body.address || {};
  const lat = Number(a.lat);
  const lng = Number(a.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new HttpError(400, 'Pick a delivery location on the map');
  const address = {
    house: requireString(a.house, 'House / street', 200),
    landmark: String(a.landmark || '').slice(0, 120),
    area: requireString(a.area, 'Area', 400),
    city: String(a.city || '').slice(0, 80),
    state: String(a.state || '').slice(0, 80),
    pincode: String(a.pincode || '').slice(0, 10),
    lat,
    lng,
  };
  const phone = String(body.phone || profile.phone || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(400, 'Enter a valid mobile number');

  const priced = await priceCart(body.items, profile);
  const orderNumber = await newOrderNumber();
  const rzp = await createRazorpayOrder({
    amountPaise: Math.round(priced.total * 100),
    receipt: orderNumber,
    notes: { orderNumber, userId: uid, role: profile.role },
  });

  const now = FieldValue.serverTimestamp();
  const batch = adminDb.batch();
  batch.set(adminDb.collection('orders').doc(orderNumber), {
    orderNumber,
    userId: uid,
    userName: profile.name,
    userEmail: profile.email,
    userPhone: phone,
    role: profile.role,
    businessName: profile.businessName || null,
    isBulk: priced.isBulk,
    items: priced.lines,
    subtotal: priced.subtotal,
    deliveryFee: priced.deliveryFee,
    discount: priced.discount,
    total: priced.total,
    currency: 'INR',
    address,
    orderStatus: 'placed',
    paymentStatus: 'pending',
    paymentMethod: 'razorpay',
    razorpayOrderId: rzp.id,
    statusHistory: [],
    createdAt: now,
    updatedAt: now,
  });
  batch.set(adminDb.collection('payments').doc(rzp.id), {
    orderId: orderNumber,
    userId: uid,
    amount: priced.total,
    currency: 'INR',
    paymentMethod: 'razorpay',
    razorpayOrderId: rzp.id,
    paymentStatus: 'created',
    verificationStatus: 'pending',
    createdAt: now,
  });
  // Remember the address for next time.
  batch.update(adminDb.collection('users').doc(uid), { address, phone });
  await batch.commit();

  return {
    orderId: orderNumber,
    orderNumber,
    razorpayOrderId: rzp.id,
    amount: rzp.amount,
    keyId: publicKeyId(),
  };
});
