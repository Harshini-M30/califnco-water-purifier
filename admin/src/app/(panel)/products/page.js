'use client';
import { useMemo, useState } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Badge, Card, PageHeader, Tabs } from '@/components/ui';
import { inr, useLiveCollection } from '@/lib/client';

export default function ProductsPage() {
  const { data } = useLiveCollection('products', { order: 'sortOrder', max: 500 });
  const [cat, setCat] = useState('All');
  const products = useMemo(() => [...data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)), [data]);
  const cats = ['All', ...new Set(products.map((p) => p.category))];
  const list = products.filter((p) => cat === 'All' || p.category === cat);

  // Admins can edit stock / visibility directly (allowed by Firestore rules for role=admin only).
  const save = (id, fields) => updateDoc(doc(db, 'products', id), { ...fields, updatedAt: serverTimestamp() });

  return (
    <>
      <PageHeader title="Products" subtitle={`${products.length} products · retail and dealer wholesale pricing`} />
      <Tabs value={cat} onChange={setCat} options={cats.map((c) => ({ value: c, label: c }))} />
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">MRP</th>
              <th className="px-4 py-3">Retail</th>
              <th className="px-4 py-3">Wholesale</th>
              <th className="px-4 py-3">Dealer min</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Visible</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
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
                <td className="px-4 py-2 font-semibold text-teal-700">{inr(p.wholesalePrice)}</td>
                <td className="px-4 py-2">{p.minDealerQty}</td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    defaultValue={p.stock}
                    min={0}
                    onBlur={(e) => Number(e.target.value) !== p.stock && save(p.id, { stock: Math.max(0, Number(e.target.value)) })}
                    className={`w-20 rounded-md border px-2 py-1 ${p.stock < 10 ? 'border-red-300 text-red-600' : 'border-slate-300'}`}
                  />
                </td>
                <td className="px-4 py-2">
                  <button onClick={() => save(p.id, { isActive: !p.isActive })}>
                    <Badge status={p.isActive ? 'approved' : 'rejected'}>{p.isActive ? 'Live' : 'Hidden'}</Badge>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
