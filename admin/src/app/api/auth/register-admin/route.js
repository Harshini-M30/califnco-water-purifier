// POST /api/auth/register-admin — creates an admin account, only for people who hold the
// private access code (ADMIN_SIGNUP_CODE). Roles are never granted from the client.
import crypto from 'node:crypto';
import { adminAuth, adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { HttpError, requireString } from '@/lib/server/http';

const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();

function assertAccessCode(code) {
  const expected = process.env.ADMIN_SIGNUP_CODE;
  if (!expected) throw new HttpError(503, 'Admin sign up is not enabled.');
  if (!crypto.timingSafeEqual(digest(String(code || '').trim().toUpperCase()), digest(expected.trim().toUpperCase()))) {
    throw new HttpError(403, 'Admin access code is incorrect.');
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    assertAccessCode(body.accessCode);
    const name = requireString(body.name, 'Name', 80);
    const email = requireString(body.email, 'Email', 160).toLowerCase();
    const phone = String(body.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(400, 'Enter a valid mobile number');
    if (typeof body.password !== 'string' || body.password.length < 8) throw new HttpError(400, 'Use at least 8 characters for an admin password');

    const user = await adminAuth.createUser({ email, password: body.password, displayName: name });
    try {
      await adminDb.collection('users').doc(user.uid).set({
        uid: user.uid, name, email, phone, role: 'admin', createdAt: FieldValue.serverTimestamp(),
      });
    } catch (e) {
      await adminAuth.deleteUser(user.uid).catch(() => {}); // never leave an account without a profile
      throw e;
    }
    return Response.json({ ok: true });
  } catch (e) {
    if (e.code === 'auth/email-already-exists') return Response.json({ error: 'This email is already registered.' }, { status: 409 });
    if (e.code === 'auth/invalid-email') return Response.json({ error: 'Please enter a valid email.' }, { status: 400 });
    const status = e.status || 500;
    if (status === 500) console.error(e);
    return Response.json({ error: status === 500 ? 'Something went wrong. Please try again.' : e.message }, { status });
  }
}
