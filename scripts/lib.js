// Shared helpers for one-off admin scripts (run locally, never deployed).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);

const serviceAccount = JSON.parse(fs.readFileSync(path.join(root, 'serviceAccount.json'), 'utf8'));
const app = initializeApp({ credential: cert(serviceAccount) });
export const auth = getAuth(app);
export const db = getFirestore(app);
