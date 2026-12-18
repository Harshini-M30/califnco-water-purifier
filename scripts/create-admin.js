// Creates (or resets) the admin account and gives it role "admin" in Firestore.
// Usage: node create-admin.js [password]
import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { auth, db, env } from './lib.js';

const email = env.ADMIN_EMAIL || 'admin@califnco.com';
const password = process.argv[2] || `Cal@${crypto.randomBytes(4).toString('hex')}`;

let user;
try {
  user = await auth.getUserByEmail(email);
  await auth.updateUser(user.uid, { password, displayName: 'Califnco Admin', emailVerified: true });
} catch {
  user = await auth.createUser({ email, password, displayName: 'Califnco Admin', emailVerified: true });
}

await db.collection('users').doc(user.uid).set(
  { uid: user.uid, name: 'Califnco Admin', email, phone: '', role: 'admin', createdAt: FieldValue.serverTimestamp() },
  { merge: true },
);

console.log(`Admin ready: ${email}`);
console.log(`Password:    ${password}`);
