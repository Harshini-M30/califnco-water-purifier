'use client';
import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db } from './firebase';

/** Calls an admin API route with the signed-in admin's ID token. */
export async function adminApi(path, body) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

/** Realtime collection listener, newest first. Updates without page refresh. */
export function useLiveCollection(name, { order = 'createdAt', max = 300 } = {}) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  useEffect(() => {
    const q = query(collection(db, name), orderBy(order, 'desc'), limit(max));
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false, error: null, changes: snap.docChanges() }),
      (error) => setState({ data: [], loading: false, error: error.message }),
    );
  }, [name, order, max]);
  return state;
}

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
export const toDate = (ts) => (ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null);
export const fmtDate = (ts) =>
  toDate(ts)?.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) || '—';
export const title = (s = '') => String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
