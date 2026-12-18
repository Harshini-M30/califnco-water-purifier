import { connection } from 'next/server';

// GET /api/health — quick check that the backend is deployed and configured (never returns secret values).
export async function GET() {
  await connection();
  const has = (k) => Boolean(process.env[k] || process.env[`EXPO_PUBLIC_${k}`]);
  return Response.json({
    ok: true,
    configured: {
      firebaseAdmin: has('FIREBASE_SERVICE_ACCOUNT'),
      razorpay: has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET'),
      sms: has('TEXTBEE_API_KEY') && has('TEXTBEE_DEVICE_ID'),
      email: has('EMAILJS_SERVICE_ID') && has('EMAILJS_PUBLIC_KEY'),
    },
  });
}
