// Calls to the trusted backend (Next.js API routes deployed on Vercel with the admin panel).
// Anything involving money, roles or notifications goes through here, never straight to Firestore.
import { auth } from './firebase';

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');

async function request(path, body, { signedOut } = {}) {
  const user = auth.currentUser;
  if (!user && !signedOut) throw new Error('Please sign in again.');
  const token = signedOut ? null : await user.getIdToken();

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error('Network error. Check your internet connection.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Our server had a problem. Please try again in a moment.');
  return data;
}

export const api = {
  registerAdmin: (payload) => request('/api/auth/register-admin', payload, { signedOut: true }),
  createOrder: (payload) => request('/api/orders', payload),
  verifyPayment: (payload) => request('/api/payments/verify', payload),
  checkPayment: (orderId) => request('/api/payments/check', { orderId }),
  paymentFailed: (payload) => request('/api/payments/failed', payload),
  bookService: (payload) => request('/api/service', payload),
  // Admin actions (server re-checks the admin role)
  updateOrderStatus: (orderId, status) => request('/api/admin/orders/status', { orderId, status }),
  decideDealer: (uid, decision, reason) => request('/api/admin/dealers/decision', { uid, decision, reason }),
  updateService: (id, status, technician) => request('/api/admin/service/update', { id, status, technician }),
};
