// POST /api/admin/orders/status — admin moves an order along placed → confirmed → shipped → delivered.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError } from '@/lib/server/http';
import { notifyUser } from '@/lib/server/notify';

const FLOW = ['placed', 'confirmed', 'shipped', 'delivered'];
const MESSAGES = {
  confirmed: 'has been confirmed and is being packed',
  shipped: 'has been shipped and is on the way',
  delivered: 'has been delivered. Enjoy pure water!',
  cancelled: 'has been cancelled. Any payment will be refunded in 5-7 days',
};

export const POST = handler(
  async ({ body }) => {
    const { orderId, status } = body;
    if (![...FLOW, 'cancelled'].includes(status)) throw new HttpError(400, 'Invalid status');
    const ref = adminDb.collection('orders').doc(String(orderId || ''));
    const snap = await ref.get();
    if (!snap.exists) throw new HttpError(404, 'Order not found');
    const o = snap.data();
    if (o.paymentStatus !== 'paid') throw new HttpError(400, 'Order is not paid yet');
    if (['delivered', 'cancelled'].includes(o.orderStatus)) throw new HttpError(400, `Order already ${o.orderStatus}`);

    await ref.update({
      orderStatus: status,
      statusHistory: FieldValue.arrayUnion({ status, at: new Date() }),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const text = `Your order #${orderId} ${MESSAGES[status]}.`;
    await notifyUser(o.userId, {
      type: 'order',
      orderId,
      title: `Order ${status}`,
      body: text,
      sms: ['shipped', 'delivered', 'cancelled'].includes(status) ? `Califnco: ${text}` : undefined,
    });
    return { ok: true };
  },
  { role: 'admin' },
);
