// All outbound notifications: in-app feed (Firestore), push (Expo -> FCM), SMS (TextBee), email (EmailJS).
// Every channel is best-effort: one failing channel never breaks the business action.
import 'server-only';
import { adminDb, FieldValue } from './firebaseAdmin';

const env = (name) => process.env[name] || process.env[`EXPO_PUBLIC_${name}`];

export async function sendPush(tokens, { title, body, data }) {
  const to = [...new Set(tokens.filter((t) => typeof t === 'string' && t.startsWith('ExponentPushToken')))];
  if (!to.length) return { skipped: 'no push token' };
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(to.map((t) => ({ to: t, title, body, data, sound: 'default', channelId: 'default', priority: 'high' }))),
  });
  return res.json();
}

export async function sendSms(phone, message) {
  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (!apiKey || !deviceId || digits.length !== 10) return { skipped: 'sms not configured' };
  const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
    body: JSON.stringify({ recipients: [`+91${digits}`], message }),
  });
  return { status: res.status };
}

/** EmailJS REST API. Requires "Allow EmailJS API for non-browser applications" in the EmailJS account. */
export async function sendEmail(templateKey, params) {
  const templateId = env(templateKey === 'admin' ? 'EMAILJS_ADMIN_TEMPLATE_ID' : 'EMAILJS_CUSTOMER_TEMPLATE_ID');
  const serviceId = env('EMAILJS_SERVICE_ID');
  const publicKey = env('EMAILJS_PUBLIC_KEY');
  if (!templateId || !serviceId || !publicKey) return { skipped: 'email not configured' };
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      accessToken: process.env.EMAILJS_PRIVATE_KEY || undefined,
      template_params: { ...params, admin_email: process.env.ADMIN_EMAIL },
    }),
  });
  return { status: res.status, text: await res.text() };
}

/**
 * All order details for the EmailJS templates. Several aliases per field so any
 * common template variable name ({{customer_name}}, {{total_amount}}, ...) is filled.
 * Money values are plain numbers because the templates print the ₹ sign themselves.
 */
export function orderEmailParams(order, orderId, paymentId) {
  const num = (n) => Number(n || 0).toLocaleString('en-IN');
  const a = order.address || {};
  const address = [a.house, a.area, a.landmark, a.city, a.pincode].filter(Boolean).join(', ');
  const products = (order.items || []).map((i) => `${i.name} × ${i.qty} — ₹${num(i.price * i.qty)}`).join('\n');
  const date = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const p = {
    customer_name: order.userName, customer_email: order.userEmail, customer_phone: order.userPhone,
    order_id: orderId, order_date: date, payment_method: 'Razorpay (Test Mode)', payment_status: 'Paid',
    payment_id: paymentId, products, subtotal: num(order.subtotal), delivery_charges: num(order.deliveryFee),
    discount: num(order.discount), total_amount: num(order.total), delivery_address: address,
    order_type: order.isBulk ? 'Dealer bulk order' : 'Customer order',
  };
  return {
    ...p,
    name: p.customer_name, user_name: p.customer_name, email: p.customer_email, user_email: p.customer_email,
    phone: p.customer_phone, user_phone: p.customer_phone, mobile: p.customer_phone,
    order_number: orderId, date, order_time: date, transaction_id: paymentId, status: p.payment_status,
    items: products, order_items: products, product_list: products, product_details: products,
    sub_total: p.subtotal, delivery_charge: p.delivery_charges, delivery_fee: p.delivery_charges,
    shipping_charges: p.delivery_charges, delivery: p.delivery_charges,
    total: p.total_amount, grand_total: p.total_amount, amount: p.total_amount, order_total: p.total_amount,
    address, shipping_address: address, customer_address: address,
  };
}

/**
 * Notify one user on every channel they have.
 * @param {string} uid
 * @param {{title:string, body:string, type:string, orderId?:string, sms?:string, email?:object}} n
 */
export async function notifyUser(uid, n) {
  const snap = await adminDb.collection('users').doc(uid).get();
  const user = snap.data() || {};
  const results = await Promise.allSettled([
    adminDb.collection('notifications').add({
      userId: uid,
      title: n.title,
      body: n.body,
      type: n.type,
      orderId: n.orderId || null,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    }),
    sendPush([user.pushToken], { title: n.title, body: n.body, data: { orderId: n.orderId, type: n.type } }),
    n.sms ? sendSms(user.phone, n.sms) : null,
    n.email ? sendEmail('customer', { to_email: user.email, to_name: user.name, ...n.email }) : null,
  ]);
  results.forEach((r) => r.status === 'rejected' && console.warn('notify channel failed:', r.reason?.message));
  return results;
}

/** Push to every admin device (admin app) + admin email. */
export async function notifyAdmins({ title, body, data, email }) {
  const admins = await adminDb.collection('users').where('role', '==', 'admin').get();
  const tokens = admins.docs.map((d) => d.data().pushToken);
  // Order emails go to the people who registered as admins. ADMIN_EMAIL is only the fallback.
  const emails = [...new Set(admins.docs.map((d) => d.data().email).filter((e) => e && e !== process.env.ADMIN_EMAIL))];
  return Promise.allSettled([
    sendPush(tokens, { title, body, data }),
    email ? sendEmail('admin', { to_email: emails.join(',') || process.env.ADMIN_EMAIL, to_name: 'Califnco Admin', ...email }) : null,
  ]);
}
