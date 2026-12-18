// POST /api/payments/verify — verifies the Razorpay signature, marks the order paid,
// reduces stock (transaction) and sends push + SMS + email to the customer and the admin.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError } from '@/lib/server/http';
import { verifySignature } from '@/lib/server/razorpay';
import { notifyAdmins, notifyUser, orderEmailParams } from '@/lib/server/notify';

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

export const POST = handler(async ({ body, caller }) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  const orderRef = adminDb.collection('orders').doc(String(orderId || ''));

  const valid = verifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
  if (!valid) throw new HttpError(400, 'Payment signature mismatch');

  const order = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) throw new HttpError(404, 'Order not found');
    const o = snap.data();
    if (o.userId !== caller.uid) throw new HttpError(403, 'Not your order');
    if (o.razorpayOrderId !== razorpay_order_id) throw new HttpError(400, 'Payment does not match this order');
    if (o.paymentStatus === 'paid') return { ...o, alreadyPaid: true };

    const productRefs = o.items.map((i) => adminDb.collection('products').doc(i.productId));
    const productSnaps = await Promise.all(productRefs.map((r) => tx.get(r)));
    productSnaps.forEach((ps, i) => {
      if (ps.exists) tx.update(productRefs[i], { stock: Math.max(0, (ps.data().stock || 0) - o.items[i].qty) });
    });

    const at = new Date();
    tx.update(orderRef, {
      paymentStatus: 'paid',
      razorpayPaymentId: razorpay_payment_id,
      paidAt: FieldValue.serverTimestamp(),
      statusHistory: [{ status: 'placed', at }],
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.set(
      adminDb.collection('payments').doc(razorpay_order_id),
      { paymentStatus: 'paid', verificationStatus: 'verified', razorpayPaymentId: razorpay_payment_id, verifiedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    if (o.discount) tx.update(adminDb.collection('users').doc(o.userId), { referralUsed: true });
    return o;
  });

  if (!order.alreadyPaid) {
    const items = order.items.map((i) => `${i.qty} x ${i.name}`).join(', ');
    const addr = `${order.address.house}, ${order.address.area}`;
    const details = orderEmailParams(order, orderId, razorpay_payment_id);
    await Promise.allSettled([
      notifyUser(order.userId, {
        type: 'order',
        orderId,
        title: 'Order confirmed 🎉',
        body: `Payment of ${inr(order.total)} received for order #${orderId}.`,
        sms: `Califnco: Your order #${orderId} for ${inr(order.total)} is confirmed. Payment ID ${razorpay_payment_id}. Thank you!`,
        email: {
          ...details,
          subject: `Order #${orderId} confirmed`,
          message: `Thank you for your order! We received ${inr(order.total)} for: ${items}. It will be delivered to ${addr}.`,
        },
      }),
      notifyAdmins({
        title: `New ${order.isBulk ? 'bulk ' : ''}order #${orderId}`,
        body: `${order.userName} paid ${inr(order.total)}`,
        data: { orderId },
        email: {
          ...details,
          subject: `New order #${orderId} — ${inr(order.total)}`,
          message: `${order.userName} (${order.role}) placed order #${orderId} for ${inr(order.total)}: ${items}.`,
        },
      }),
    ]);
  }
  return { ok: true, orderId };
});
