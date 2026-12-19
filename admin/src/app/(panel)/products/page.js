'use client';
import { useMemo, useState } from 'react';
import { Package } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Badge, Empty, PageHeader, Table, Tabs, Toolbar } from '@/components/ui';
import { inr, matches, useLiveCollection, useUrlSearch } from '@/lib/client';

export default function ProductsPage() {
  const { data, loading } = useLiveCollection('products', { order: 'sortOrder', max: 500 });
  const [cat, setCat] = useState('All');
  const [search, setSearch] = useUrlSearch();
  const products = useMemo(() => [...data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)), [data]);
  const cats = ['All', ...new Set(products.map((p) => p.category))];
  const list = products.filter((p) => (search.trim() ? matches(search, p.name, p.category) : cat === 'All' || p.category === cat));

  // Admins can edit stock / visibility directly (allowed by Firestore rules for role=admin only).
  const save = (id, fields) => updateDoc(doc(db, 'products', id), { ...fields, updatedAt: serverTimestamp() });

  return (
    <>
      <PageHeader title="Products" subtitle={`${products.length} products with retail and dealer prices`} />
      <Toolbar search={search} onSearch={setSearch} placeholder="Product or category">
        <Tabs value={cat} onChange={setCat} options={cats.map((c) => ({ value: c, label: c }))} />
      </Toolbar>
      <Table head={['Product', 'Category', 'MRP', 'Retail price', 'Dealer price', 'Dealer minimum', 'Stock', 'In the app']} empty={!loading && !list.length && <Empty icon={Package}>No products match.</Empty>}>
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
                  <input
                    type="number"
                    aria-label={`Stock of ${p.name}`}
                    defaultValue={p.stock}
                    min={0}
                    onBlur={(e) => Number(e.target.value) !== p.stock && save(p.id, { stock: Math.max(0, Number(e.target.value)) })}
                    className={`w-20 rounded-md border px-2 py-1 ${p.stock < 10 ? 'border-red-300 text-red-600' : 'border-slate-300'}`}
                  />
                </td>
                <td className="px-4 py-2">
                  <button onClick={() => save(p.id, { isActive: !p.isActive })} title={p.isActive ? 'Click to hide' : 'Click to show'}>
                    <Badge status={p.isActive ? 'approved' : 'rejected'}>{p.isActive ? 'Visible' : 'Hidden'}</Badge>
                  </button>
                </td>
              </tr>
            ))}
          </Table>
    </>
  );
}
