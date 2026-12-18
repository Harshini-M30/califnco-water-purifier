// Seeds the 56-product catalogue into Firestore.
// For every product an AI image is generated from its description (FLUX.1-schnell on
// Cloudflare Workers AI — free daily allowance; Hugging Face Inference now requires paid credits),
// uploaded to Cloudinary (free image hosting) and its URL stored in products/{id}.imageUrl.
// Re-running is safe: images already on Cloudinary are reused.
//
// Usage: node seed-products.js [--only=<id>] [--force-images]
import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { db, env } from './lib.js';
import { CATALOG } from './catalog.js';

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.split('=')[1];
const forceImages = args.includes('--force-images');
const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret, CLOUDFLARE_ACCOUNT_ID: cfAccount, CLOUDFLARE_API_TOKEN: cfToken } = env;
const cloudAuth = 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function existingImage(publicId) {
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload/${publicId}`, { headers: { Authorization: cloudAuth } });
  return r.ok ? (await r.json()).secure_url : null;
}

async function generateImage(prompt) {
  if (!cfAccount || !cfToken) throw new Error('CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN missing in .env');
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, steps: 6 }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.result?.image) return Buffer.from(j.result.image, 'base64');
    const msg = JSON.stringify(j.errors || j).slice(0, 160);
    if (r.status === 429 || /neuron|quota|limit/i.test(msg)) console.warn('  daily free limit reached?', msg);
    console.warn(`  attempt ${attempt} failed (${r.status}): ${msg}`);
    await sleep(4000 * attempt);
  }
  throw new Error('Image generation failed');
}

async function uploadToCloudinary(buffer, publicId) {
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `overwrite=true&public_id=${publicId}&timestamp=${timestamp}${secret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');
  const form = new FormData();
  form.append('file', `data:image/jpeg;base64,${buffer.toString('base64')}`);
  form.append('public_id', publicId);
  form.append('overwrite', 'true');
  form.append('timestamp', String(timestamp));
  form.append('api_key', key);
  form.append('signature', signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
  const j = await r.json();
  if (!r.ok) throw new Error('Cloudinary upload failed: ' + JSON.stringify(j));
  return j.secure_url;
}

// Cloudinary delivery transformation: square, white padded, auto format/quality.
const deliveryUrl = (url) => url.replace('/upload/', '/upload/c_pad,b_white,w_800,h_800,q_auto,f_auto/');

async function seedOne(p) {
  const publicId = `califnco/products/${p.id}`;
  let url = forceImages ? null : await existingImage(publicId);
  if (url) {
    console.log(`• ${p.name} — image exists`);
  } else {
    console.log(`• ${p.name} — generating image…`);
    url = await uploadToCloudinary(await generateImage(p.imagePrompt), publicId);
  }
  const { imagePrompt, ...data } = p;
  await db.collection('products').doc(p.id).set(
    { ...data, imageUrl: deliveryUrl(url), imagePrompt, updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
}

async function removeSampleDocs() {
  const samples = { products: 'product_001', orders: 'order_001', payments: 'payment_001', dealers: 'dealer_001', reviews: 'review_001' };
  for (const [col, id] of Object.entries(samples)) {
    const ref = db.collection(col).doc(id);
    if ((await ref.get()).exists) {
      await ref.delete();
      console.log(`Removed placeholder ${col}/${id}`);
    }
  }
}

const list = only ? CATALOG.filter((p) => p.id === only) : CATALOG;
if (!only) await removeSampleDocs();
console.log(`Seeding ${list.length} products…`);

const failed = [];
const queue = [...list];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const p = queue.shift();
      try {
        await seedOne(p);
      } catch (e) {
        failed.push(p.id);
        console.error(`✗ ${p.name}: ${e.message}`);
      }
    }
  }),
);
console.log(`Done. ${list.length - failed.length} ok, ${failed.length} failed${failed.length ? ': ' + failed.join(', ') : ''}`);
process.exit(failed.length ? 1 : 0);
