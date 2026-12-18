// Calls to the trusted backend (Next.js API routes deployed on Vercel with the admin panel).
// Anything involving money, roles or notifications goes through here, never straight to Firestore.
import { auth } from './firebase';

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');

async function request(path, body) {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error('Network error. Check your internet connection.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  createOrder: (payload) => request('/api/orders', payload),
  verifyPayment: (payload) => request('/api/payments/verify', payload),
  paymentFailed: (payload) => request('/api/payments/failed', payload),
  bookService: (payload) => request('/api/service', payload),
  // Admin actions (server re-checks the admin role)
  updateOrderStatus: (orderId, status) => request('/api/admin/orders/status', { orderId, status }),
  decideDealer: (uid, decision, reason) => request('/api/admin/dealers/decision', { uid, decision, reason }),
  updateService: (id, status, technician) => request('/api/admin/service/update', { id, status, technician }),
};
