// POST /api/service — books a doorstep service visit.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError, requireString } from '@/lib/server/http';
import { notifyAdmins, notifyUser } from '@/lib/server/notify';

const TYPES = ['Installation', 'Repair', 'Filter Replacement', 'AMC Service', 'Water Quality Test'];

export const POST = handler(async ({ body, caller }) => {
  if (!TYPES.includes(body.serviceType)) throw new HttpError(400, 'Choose a service type');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) throw new HttpError(400, 'Choose a date');
  const booking = {
    userId: caller.uid,
    userName: caller.profile.name,
    email: caller.profile.email,
    phone: caller.profile.phone,
    role: caller.profile.role,
    serviceType: body.serviceType,
    productName: String(body.productName || '').slice(0, 120),
    date: body.date,
    slot: requireString(body.slot, 'Time slot', 40),
    address: requireString(body.address, 'Address', 400),
    notes: String(body.notes || '').slice(0, 500),
    status: 'requested',
    technician: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
  const ref = await adminDb.collection('serviceBookings').add(booking);

  await Promise.allSettled([
    notifyUser(caller.uid, {
      type: 'service',
      title: 'Service booked',
      body: `${booking.serviceType} on ${booking.date} (${booking.slot}). We will assign a technician soon.`,
      sms: `Califnco: Your ${booking.serviceType} visit is booked for ${booking.date}, ${booking.slot}. Ref ${ref.id.slice(0, 6).toUpperCase()}.`,
    }),
    notifyAdmins({ title: 'New service request', body: `${booking.userName}: ${booking.serviceType} on ${booking.date}` }),
  ]);
  return { ok: true, id: ref.id };
});
