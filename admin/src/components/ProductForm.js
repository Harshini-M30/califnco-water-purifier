'use client';
// Side panel to add a product or edit every detail of one. Nothing is stored until Save is pressed.
import { useCallback, useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button, Notice } from './ui';
import { adminApi } from '@/lib/client';

const BLANK = { name: '', category: '', description: '', mrp: '', price: '', wholesalePrice: '', minDealerQty: 5, stock: 50, isActive: true, specs: [] };
const box = 'w-full rounded-xl border border-line bg-canvas px-3.5 text-[15px] outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10';

const toForm = (p) => {
  const f = { ...BLANK, ...p };
  return { ...Object.fromEntries(Object.keys(BLANK).map((k) => [k, f[k] ?? BLANK[k]])), specs: (f.specs || []).map((s) => `${s.label}: ${s.value}`).join('\n') };
};
const readSpecs = (text) =>
  text.split('\n').filter((l) => l.trim()).map((l) => {
    const i = l.indexOf(':');
    return i < 0 ? { label: l, value: '' } : { label: l.slice(0, i), value: l.slice(i + 1) };
  });

/** Shrinks the chosen photo to at most 1000 px so it uploads quickly. */
async function readPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

export default function ProductForm({ product, categories, onClose, onSaved }) {
  const [start] = useState(() => toForm(product));
  const [form, setForm] = useState(start);
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = Boolean(image) || Object.keys(start).some((k) => String(form[k]) !== String(start[k]));
  const bind = (k) => ({ name: k, value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const number = (k, min) => <input type="number" inputMode="numeric" step="1" min={min} required className={`${box} h-11`} {...bind(k)} />;

  const close = useCallback(() => {
    if (!busy && (!changed || window.confirm('Close without saving your changes?'))) onClose();
  }, [busy, changed, onClose]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      setImage(await readPhoto(file));
    } catch {
      setError('This file is not a photo we can read. Use a JPG, PNG or WebP.');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!product && !image) return setError('Add a product photo');
    setBusy(true);
    try {
      await adminApi('/api/admin/products/save', { ...form, id: product?.id, specs: readSpecs(form.specs), image: image || undefined });
      onSaved(`${form.name.trim()} ${product ? 'saved' : 'added'}. ${form.isActive ? 'The app shows it now.' : 'It is hidden in the app.'}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const heading = product ? 'Edit product' : 'Add product';
  const photo = image || product?.imageUrl;
  return (
    <div className="fade-in fixed inset-0 z-40 flex justify-end bg-navy-deep/50" onClick={close}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label={heading} className="drawer-in flex h-full w-full max-w-lg flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-lg font-bold text-navy">{heading}</h2>
          <button type="button" onClick={close} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-muted hover:text-navy"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-slate-300 p-4 transition focus-within:border-brand hover:border-brand hover:bg-brand-soft/40">
            {photo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={photo} alt="Product photo" className="h-24 w-24 rounded-xl border border-line bg-white object-contain" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-brand-soft text-brand"><ImagePlus className="h-7 w-7" /></span>
            )}
            <span>
              <span className="block font-semibold text-brand">{photo ? 'Change photo' : 'Choose photo'}</span>
              <span className="mt-1 block text-[13px] text-muted">JPG, PNG or WebP. A plain white background looks best.</span>
            </span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" />
          </label>

          <Field label="Product name"><input required maxLength={120} className={`${box} h-11`} {...bind('name')} /></Field>
          <Field label="Category">
            <select required className={`${box} h-11`} {...bind('category')}>
              <option value="" disabled>Choose a category</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>

          <div className="grid grid-cols-3 gap-3">
            <Field label="MRP (₹)">{number('mrp', 1)}</Field>
            <Field label="Retail (₹)">{number('price', 1)}</Field>
            <Field label="Dealer (₹)">{number('wholesalePrice', 1)}</Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Stock">{number('stock', 0)}</Field>
            <Field label="Dealer minimum" hint="Smallest bulk order">{number('minDealerQty', 1)}</Field>
          </div>

          <Field label="Description"><textarea required rows={3} maxLength={2000} className={`${box} py-2.5`} {...bind('description')} /></Field>
          <Field label="Specifications" hint="One per line, like Capacity: 8 L"><textarea rows={4} className={`${box} py-2.5`} {...bind('specs')} /></Field>

          <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-5 w-5 accent-brand" />
            Show this product in the app
          </label>
        </div>

        <div className="border-t border-line px-6 py-4">
          <Notice tone="error">{error}</Notice>
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" loading={busy} disabled={!changed}>{product ? 'Save changes' : 'Add product'}</Button>
            <Button type="button" variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
          </div>
        </div>
      </form>
    </div>
  );
}
