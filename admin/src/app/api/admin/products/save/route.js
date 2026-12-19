// POST /api/admin/products/save — adds a product (no id) or updates one. Changes show in the app live.
import { adminDb, FieldValue } from '@/lib/server/firebaseAdmin';
import { uploadProductImage } from '@/lib/server/cloudinary';
import { handler, HttpError, requireString } from '@/lib/server/http';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60);

function wholeNumber(v, name, min, max) {
  const n = Number(v);
  if (v === '' || v === null || !Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${name} must be a whole number from ${min} to ${max}`);
  return n;
}

function readProduct(body) {
  const product = {
    name: requireString(body.name, 'Product name', 120),
    category: requireString(body.category, 'Category', 60),
    description: requireString(body.description, 'Description', 2000),
    mrp: wholeNumber(body.mrp, 'MRP', 1, 1000000),
    price: wholeNumber(body.price, 'Retail price', 1, 1000000),
    wholesalePrice: wholeNumber(body.wholesalePrice, 'Dealer price', 1, 1000000),
    minDealerQty: wholeNumber(body.minDealerQty, 'Dealer minimum', 1, 1000),
    stock: wholeNumber(body.stock, 'Stock', 0, 100000),
    isActive: body.isActive !== false,
    specs: (Array.isArray(body.specs) ? body.specs : [])
      .slice(0, 12)
      .map((s) => ({ label: String(s?.label || '').trim().slice(0, 40), value: String(s?.value || '').trim().slice(0, 120) }))
      .filter((s) => s.label && s.value),
  };
  if (product.price > product.mrp) throw new HttpError(400, 'Retail price cannot be more than the MRP');
  if (product.wholesalePrice >= product.price) throw new HttpError(400, 'Dealer price must be lower than the retail price');
  return product;
}

export const POST = handler(
  async ({ body }) => {
    const product = readProduct(body);
    const products = adminDb.collection('products');
    const now = FieldValue.serverTimestamp();

    if (body.id) {
      const ref = products.doc(String(body.id));
      if (!(await ref.get()).exists) throw new HttpError(404, 'Product not found');
      if (body.image) product.imageUrl = await uploadProductImage(body.image, ref.id);
      await ref.update({ ...product, updatedAt: now });
      return { id: ref.id };
    }

    if (!body.image) throw new HttpError(400, 'Add a product photo');
    let id = slug(product.name);
    if (!id) throw new HttpError(400, 'Product name needs letters or numbers');
    if ((await products.doc(id).get()).exists) id += `-${Date.now().toString(36)}`;
    const first = (await products.orderBy('sortOrder').limit(1).get()).docs[0];
    const imageUrl = await uploadProductImage(body.image, id);
    // create() fails instead of overwriting if the same id appears in between.
    await products.doc(id).create({
      ...product,
      id,
      brand: 'Califnco',
      imageUrl,
      rating: 0,
      reviewCount: 0,
      sortOrder: (first?.data().sortOrder ?? 0) - 1, // newest first in the app
      createdAt: now,
      updatedAt: now,
    });
    return { id };
  },
  { role: 'admin' },
);
