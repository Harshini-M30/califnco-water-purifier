// POST /api/admin/dealers/decision — approve or reject a dealer. Only the server can change dealer status.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { handler, HttpError } from '@/lib/server/http';
import { notifyUser } from '@/lib/server/notify';

export const POST = handler(
  async ({ body, caller }) => {
    const { uid, decision } = body;
    if (!['approved', 'rejected'].includes(decision)) throw new HttpError(400, 'Invalid decision');
    const dealerRef = adminDb.collection('dealers').doc(String(uid || ''));
    const userRef = adminDb.collection('users').doc(String(uid || ''));
    const [dealer, user] = await Promise.all([dealerRef.get(), userRef.get()]);
    if (!dealer.exists || user.data()?.role !== 'dealer') throw new HttpError(404, 'Dealer not found');

    const reason = String(body.reason || '').slice(0, 200) || null;
    const batch = adminDb.batch();
    batch.update(dealerRef, {
      status: decision,
      isActive: decision === 'approved',
      decidedAt: FieldValue.serverTimestamp(),
      decidedBy: caller.profile.email,
      rejectionReason: decision === 'rejected' ? reason : null,
    });
    batch.update(userRef, { dealerStatus: decision, rejectionReason: decision === 'rejected' ? reason : null });
    await batch.commit();

    const d = dealer.data();
    const approved = decision === 'approved';
    await notifyUser(uid, {
      type: 'dealer',
      title: approved ? 'Dealer account approved ✅' : 'Dealer application update',
      body: approved
        ? `${d.businessName} is now a Califnco dealer. Wholesale prices are unlocked!`
        : `Your dealer application for ${d.businessName} was not approved.${reason ? ' ' + reason : ''}`,
      sms: approved
        ? `Califnco: Congratulations! ${d.businessName} is approved as a dealer. Log in to see wholesale prices.`
        : `Califnco: Your dealer application for ${d.businessName} was not approved. Contact support for details.`,
      email: {
        subject: approved ? 'Your Califnco dealer account is approved' : 'Califnco dealer application update',
        order_id: '-',
        amount: '-',
        items: '-',
        message: approved
          ? `Welcome aboard! ${d.businessName} can now log in to the Califnco app to order at wholesale prices.`
          : `We could not approve ${d.businessName} at this time.${reason ? ' Reason: ' + reason : ''}`,
      },
    });
    return { ok: true };
  },
  { role: 'admin' },
);
