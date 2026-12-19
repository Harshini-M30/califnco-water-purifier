import 'server-only';
import crypto from 'node:crypto';
import { HttpError } from './http';

const MAX_LENGTH = 4_000_000; // base64 characters; Vercel rejects request bodies above 4.5 MB

/** Uploads a photo (data URL) and returns a square, white-padded delivery URL like the rest of the catalogue. */
export async function uploadProductImage(dataUrl, productId) {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) throw new HttpError(503, 'Photo upload is not set up on the server.');
  if (typeof dataUrl !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl)) throw new HttpError(400, 'Use a JPG, PNG or WebP photo');
  if (dataUrl.length > MAX_LENGTH) throw new HttpError(400, 'This photo is too large');

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `califnco/products/${productId}-${timestamp}`; // a new name each time, so phones never show the old cached photo
  const signature = crypto.createHash('sha1').update(`public_id=${publicId}&timestamp=${timestamp}${secret}`).digest('hex');
  const form = new FormData();
  for (const [k, v] of Object.entries({ file: dataUrl, public_id: publicId, timestamp: String(timestamp), api_key: key, signature })) form.append(k, v);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Cloudinary upload failed', data?.error?.message || res.status);
    throw new HttpError(502, 'The photo could not be uploaded. Please try another one.');
  }
  return data.secure_url.replace('/upload/', '/upload/c_pad,b_white,w_800,h_800,q_auto,f_auto/');
}
