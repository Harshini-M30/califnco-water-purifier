'use client';
import { useCallback, useMemo, useState } from 'react';
import { Package, Pencil, Plus } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ProductForm from '@/components/ProductForm';
import { Badge, Button, Empty, Notice, PageHeader, Table, Tabs, Toolbar } from '@/components/ui';
import { inr, matches, useLiveCollection, useUrlSearch } from '@/lib/client';

/** Stock box in the table. A Save button appears once the number is changed. */
function Stock({ product, onSave }) {
  const [value, setValue] = useState(String(product.stock));
  const [busy, setBusy] = useState(false);
  const next = Number(value);
  const changed = value !== '' && next !== product.stock;
  const submit = async (e) => {
    e.preventDefault();
    if (!changed) return;
    setBusy(true);
    await onSave(next);
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        type="number"
        aria-label={`Stock of ${product.name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        min={0}
        max={100000}
        step={1}
        className={`h-9 w-20 rounded-lg border px-2 ${product.stock < 10 ? 'border-red-300 text-red-700' : 'border-slate-300'}`}
      />
      {changed && <button disabled={busy} className="toast-in h-9 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-[#0b59c4] disabled:opacity-50">Save</button>}
    </form>
  );
}

export default function ProductsPage() {
  const { data, loading } = useLiveCollection('products', { order: 'sortOrder', max: 500 });
  const [cat, setCat] = useState('All');
  const [search, setSearch] = useUrlSearch();
  const products = useMemo(() => [...data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)), [data]);
  const categories = useMemo(() => [...new Set([...products].reverse().map((p) => p.category))].reverse(), [products]);
  const cats = ['All', ...categories];
  const [editing, setEditing] = useState(null); // null, 'new' or the product being edited
  const [notice, setNotice] = useState(null);
  const closeForm = useCallback(() => setEditing(null), []);
  const list = products.filter((p) => (search.trim() ? matches(search, p.name, p.category) : cat === 'All' || p.category === cat));

  // Stock and visibility are saved directly (Firestore rules allow it for admins only). The rest goes through the server.
  const save = async (p, fields, text) => {
    try {
      await updateDoc(doc(db, 'products', p.id), { ...fields, updatedAt: serverTimestamp() });
      setNotice({ text });
    } catch {
      setNotice({ text: `${p.name} could not be saved. Please try again.`, error: true });
    }
  };
  const onSaved = (text) => {
    if (editing === 'new') {
      setCat('All'); // the new product is the first row
      setSearch('');
    }
    setEditing(null);
    setNotice({ text });
  };

  return (
    <>
      <PageHeader title="Products" subtitle={`${products.length} products with retail and dealer prices`} right={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add product</Button>} />
      <Toolbar search={search} onSearch={setSearch} placeholder="Product or category">
        <Tabs value={cat} onChange={setCat} options={cats.map((c) => ({ value: c, label: c }))} />
      </Toolbar>
      <Notice tone={notice?.error ? 'error' : 'info'}>{notice?.text}</Notice>
      <Table head={['Product', 'Category', 'MRP', 'Retail price', 'Dealer price', 'Dealer minimum', 'Stock', 'In the app', 'Edit']} empty={!loading && !list.length && <Empty icon={Package}>No products match.</Empty>}>
            {list.map((p) => (
              <tr key={p.id} className="transition hover:bg-brand-soft/50">
                <td className="px-4 py-2">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.imageUrl} alt={p.name} className="h-12 w-12 rounded-lg border border-slate-100 bg-white object-contain" />
                    <span className="font-medium">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-2 text-slate-500">{p.category}</td>
                <td className="px-4 py-2 text-slate-400 line-through">{inr(p.mrp)}</td>
                <td className="px-4 py-2 font-semibold">{inr(p.price)}</td>
                <td className="px-4 py-2 font-semibold text-brand">{inr(p.wholesalePrice)}</td>
                <td className="px-4 py-2">{p.minDealerQty}</td>
                <td className="px-4 py-2">
                  <Stock key={p.stock} product={p} onSave={(stock) => save(p, { stock }, `Stock of ${p.name} is now ${stock}.`)} />
                </td>
                <td className="px-4 py-2">
                  <button onClick={() => save(p, { isActive: !p.isActive }, `${p.name} is ${p.isActive ? 'hidden from' : 'shown in'} the app.`)} title={p.isActive ? 'Click to hide' : 'Click to show'}>
                    <Badge status={p.isActive ? 'approved' : 'rejected'}>{p.isActive ? 'Visible' : 'Hidden'}</Badge>
                  </button>
                </td>
                <td className="px-4 py-2">
                  <button onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand-soft"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                </td>
              </tr>
            ))}
          </Table>
      {editing && <ProductForm product={editing === 'new' ? null : editing} categories={categories} onClose={closeForm} onSaved={onSaved} />}
    </>
  );
}
