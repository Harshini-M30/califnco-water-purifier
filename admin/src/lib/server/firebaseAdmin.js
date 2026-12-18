// Firebase Admin SDK (server only). Credentials come from the FIREBASE_SERVICE_ACCOUNT env var
// (base64-encoded service-account JSON), never from the client bundle.
import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

function loadCredentials() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured');
  const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  return JSON.parse(json);
}

const app = getApps()[0] || initializeApp({ credential: cert(loadCredentials()) });

export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);
export { FieldValue };
