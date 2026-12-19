import 'server-only';
import { adminDb, FieldValue } from './firebaseAdmin';
import { HttpError } from './http';
import { notifyAdmins, notifyUser, orderEmailParams } from './notify';

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

/**
 * Marks an order paid, reduces stock and sends push, SMS and email to the customer and admins.
 * Call it only after the payment was proven (signature or Razorpay API). Safe to call twice:
 * the transaction lets only the first call through.
 */
export async function confirmPayment({ orderId, uid, razorpayOrderId, paymentId }) {
  const orderRef = adminDb.collection('orders').doc(orderId);
  const order = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) throw new HttpError(404, 'Order not found');
    const o = snap.data();
    if (o.userId !== uid) throw new HttpError(403, 'Not your order');
    if (o.razorpayOrderId !== razorpayOrderId) throw new HttpError(400, 'Payment does not match this order');
    if (o.paymentStatus === 'paid') return { ...o, alreadyPaid: true };

    const productRefs = o.items.map((i) => adminDb.collection('products').doc(i.productId));
    const productSnaps = await Promise.all(productRefs.map((r) => tx.get(r)));
    productSnaps.forEach((ps, i) => {
      if (ps.exists) tx.update(productRefs[i], { stock: Math.max(0, (ps.data().stock || 0) - o.items[i].qty) });
    });

    const at = new Date();
    tx.update(orderRef, {
      paymentStatus: 'paid',
      razorpayPaymentId: paymentId,
      paidAt: FieldValue.serverTimestamp(),
      statusHistory: [{ status: 'placed', at }],
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.set(
      adminDb.collection('payments').doc(razorpayOrderId),
      { paymentStatus: 'paid', verificationStatus: 'verified', razorpayPaymentId: paymentId, verifiedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    if (o.discount) tx.update(adminDb.collection('users').doc(o.userId), { referralUsed: true });
    return o;
  });

  if (!order.alreadyPaid) {
    const items = order.items.map((i) => `${i.qty} x ${i.name}`).join(', ');
    const addr = `${order.address.house}, ${order.address.area}`;
    const details = orderEmailParams(order, orderId, paymentId);
    await Promise.allSettled([
      notifyUser(order.userId, {
        type: 'order',
        orderId,
        title: 'Order confirmed 🎉',
        body: `Payment of ${inr(order.total)} received for order #${orderId}.`,
        sms: `Califnco: Your order #${orderId} for ${inr(order.total)} is confirmed. Payment ID ${paymentId}. Thank you!`,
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
}
