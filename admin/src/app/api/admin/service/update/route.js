// POST /api/admin/service/update — service desk: assign technician and progress the visit.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError } from '@/lib/server/http';
import { notifyUser } from '@/lib/server/notify';

const STATUSES = ['requested', 'assigned', 'in_progress', 'completed', 'cancelled'];
const TEXT = {
  assigned: (b) => `Technician ${b.technician} is assigned for your ${b.serviceType} on ${b.date} (${b.slot}).`,
  in_progress: (b) => `${b.technician} has started your ${b.serviceType}.`,
  completed: (b) => `Your ${b.serviceType} is completed. Thank you for choosing Califnco!`,
  cancelled: (b) => `Your ${b.serviceType} visit on ${b.date} was cancelled.`,
};

export const POST = handler(
  async ({ body }) => {
    const { id, status } = body;
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');
    const ref = adminDb.collection('serviceBookings').doc(String(id || ''));
    const snap = await ref.get();
    if (!snap.exists) throw new HttpError(404, 'Booking not found');

    const technician = String(body.technician || snap.data().technician || '').trim().slice(0, 80) || null;
    if (status === 'assigned' && !technician) throw new HttpError(400, 'Technician name is required');
    await ref.update({ status, technician, updatedAt: FieldValue.serverTimestamp() });

    const b = { ...snap.data(), technician };
    if (TEXT[status]) {
      await notifyUser(b.userId, {
        type: 'service',
        title: 'Service update',
        body: TEXT[status](b),
        sms: ['assigned', 'completed'].includes(status) ? `Califnco: ${TEXT[status](b)}` : undefined,
      });
    }
    return { ok: true };
  },
  { role: 'admin' },
);
