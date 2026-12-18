import 'server-only';
import { adminAuth, adminDb } from './firebaseAdmin';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Wraps a route handler: JSON body parsing, auth, and uniform error responses. */
export function handler(fn, { role } = {}) {
  return async (request) => {
    try {
      const caller = await authenticate(request);
      if (role && caller.profile.role !== role) throw new HttpError(403, 'Not allowed');
      const body = await request.json().catch(() => ({}));
      const result = await fn({ body, caller, request });
      return Response.json(result ?? { ok: true });
    } catch (e) {
      const status = e.status || 500;
      if (status === 500) console.error(e);
      return Response.json({ error: status === 500 ? 'Something went wrong. Please try again.' : e.message }, { status });
    }
  };
}

/** Verifies the Firebase ID token and loads the caller's profile; role comes from Firestore, not the client. */
async function authenticate(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Please sign in.');
  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Session expired. Please sign in again.');
  }
  const snap = await adminDb.collection('users').doc(decoded.uid).get();
  if (!snap.exists) throw new HttpError(403, 'Profile not found.');
  return { uid: decoded.uid, profile: snap.data() };
}

export const requireString = (v, name, max = 300) => {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(400, `${name} is required`);
  return v.trim().slice(0, max);
};
