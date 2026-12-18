// Server-side pricing. The client never decides what it pays: prices are re-read from Firestore here.
import 'server-only';
import { adminDb } from './firebaseAdmin';
import { HttpError } from './http';

export const REFERRAL_DISCOUNT = 100;
export const FREE_DELIVERY_ABOVE = 999;
export const DELIVERY_FEE = 49;

export async function priceCart(items, profile) {
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Cart is empty');
  if (items.length > 50) throw new HttpError(400, 'Too many items');
  const isDealer = profile.role === 'dealer';

  const refs = items.map((i) => adminDb.collection('products').doc(String(i.productId)));
  const snaps = await adminDb.getAll(...refs);

  const lines = snaps.map((snap, idx) => {
    const qty = Math.floor(Number(items[idx].qty));
    if (!snap.exists || snap.data().isActive === false) throw new HttpError(400, 'A product in your cart is no longer available');
    const p = snap.data();
    if (!Number.isFinite(qty) || qty < 1 || qty > 1000) throw new HttpError(400, `Invalid quantity for ${p.name}`);
    if (isDealer && qty < (p.minDealerQty || 1)) throw new HttpError(400, `Minimum ${p.minDealerQty} units for ${p.name}`);
    if (qty > p.stock) throw new HttpError(400, `Only ${p.stock} units of ${p.name} in stock`);
    const price = isDealer ? p.wholesalePrice : p.price;
    return { productId: snap.id, name: p.name, imageUrl: p.imageUrl, category: p.category, price, qty };
  });

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const deliveryFee = isDealer || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const discount = !isDealer && profile.referredBy && !profile.referralUsed ? Math.min(REFERRAL_DISCOUNT, subtotal) : 0;
  return { lines, subtotal, deliveryFee, discount, total: subtotal + deliveryFee - discount, isBulk: isDealer };
}
