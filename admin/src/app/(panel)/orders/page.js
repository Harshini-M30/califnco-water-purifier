'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge, Button, Card, Empty, Live, PageHeader, Tabs } from '@/components/ui';
import { adminApi, fmtDate, inr, title, useLiveCollection } from '@/lib/client';

const FLOW = ['placed', 'confirmed', 'shipped', 'delivered'];
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'placed', label: 'Placed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'bulk', label: 'Dealer bulk' },
  { value: 'unpaid', label: 'Unpaid / failed' },
];

function OrderDrawer({ order, onClose }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  if (!order) return null;
  const next = FLOW[FLOW.indexOf(order.orderStatus) + 1];
  const canChange = order.paymentStatus === 'paid' && !['delivered', 'cancelled'].includes(order.orderStatus);

  const change = async (status) => {
    setBusy(status);
    setError('');
    try {
      await adminApi('/api/admin/orders/status', { orderId: order.id, status });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div className="toast-in h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-lg font-bold">#{order.id}</p>
            <p className="text-sm text-slate-500">{fmtDate(order.createdAt)}</p>
          </div>
          <button onClick={onClose} className="text-2xl text-slate-400 hover:text-slate-700">×</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge status={order.role} />
          {order.isBulk && <Badge status="assigned">Bulk order</Badge>}
          <Badge status={order.paymentStatus}>Payment {order.paymentStatus}</Badge>
          <Badge status={order.orderStatus} />
        </div>

        <div className="mt-6 flex items-center">
          {FLOW.map((s, i) => {
            const done = FLOW.indexOf(order.orderStatus) >= i && order.orderStatus !== 'cancelled';
            return (
              <div key={s} className="flex flex-1 items-center">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>{i + 1}</div>
                <span className="ml-1.5 text-xs font-medium text-slate-600">{title(s)}</span>
                {i < FLOW.length - 1 && <div className={`mx-2 h-0.5 flex-1 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
              </div>
            );
          })}
        </div>

        {canChange && (
          <div className="mt-5 flex gap-2">
            {next && <Button loading={busy === next} onClick={() => change(next)}>Mark as {title(next)}</Button>}
            <Button variant="danger" loading={busy === 'cancelled'} onClick={() => change('cancelled')}>Cancel order</Button>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-400">Customer</h3>
        <p className="mt-2 font-medium">{order.userName}{order.businessName ? ` · ${order.businessName}` : ''}</p>
        <p className="text-sm text-slate-500">{order.userEmail} · {order.userPhone}</p>

        <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-400">Delivery address</h3>
        <p className="mt-2 text-sm">{order.address?.house}{order.address?.landmark ? `, ${order.address.landmark}` : ''}</p>
        <p className="text-sm text-slate-500">{order.address?.area}</p>
        {order.address?.lat && (
          <a
            className="mt-1 inline-block text-sm font-semibold text-sky-600"
            target="_blank"
            rel="noreferrer"
            href={`https://www.openstreetmap.org/?mlat=${order.address.lat}&mlon=${order.address.lng}#map=17/${order.address.lat}/${order.address.lng}`}
          >
            View on map ↗
          </a>
        )}

        <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-400">Items</h3>
        <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {order.items?.map((it) => (
            <div key={it.productId} className="flex items-center gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.imageUrl} alt={it.name} className="h-12 w-12 rounded-lg bg-white object-contain" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{it.name}</p>
                <p className="text-xs text-slate-500">{it.qty} × {inr(it.price)}</p>
              </div>
              <p className="text-sm font-semibold">{inr(it.qty * it.price)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{inr(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{order.deliveryFee ? inr(order.deliveryFee) : 'Free'}</span></div>
          {!!order.discount && <div className="flex justify-between text-emerald-600"><span>Referral discount</span><span>−{inr(order.discount)}</span></div>}
          <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold"><span>Total</span><span>{inr(order.total)}</span></div>
        </div>

        <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-400">Payment</h3>
        <p className="mt-2 text-xs text-slate-500">Razorpay order: <span className="font-mono">{order.razorpayOrderId}</span></p>
        <p className="text-xs text-slate-500">Razorpay payment: <span className="font-mono">{order.razorpayPaymentId || '—'}</span></p>
        {order.paymentError && <p className="text-xs text-red-500">{order.paymentError}</p>}
      </div>
    </div>
  );
}

function OrdersView() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, loading, error } = useLiveCollection('orders');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const known = useRef(null);
  const [fresh, setFresh] = useState(new Set());
  const selectedId = params.get('id');
  const selected = data.find((o) => o.id === selectedId);

  // Highlight rows that appear while the page is open.
  useEffect(() => {
    if (loading) return;
    if (known.current === null) {
      known.current = new Set(data.map((o) => o.id));
      return;
    }
    const added = data.filter((o) => !known.current.has(o.id)).map((o) => o.id);
    added.forEach((id) => known.current.add(id));
    if (added.length) setFresh(new Set(added));
  }, [data, loading]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((o) => {
      const f =
        filter === 'all' ||
        (filter === 'bulk' && o.isBulk) ||
        (filter === 'unpaid' && o.paymentStatus !== 'paid') ||
        (o.paymentStatus === 'paid' && o.orderStatus === filter);
      return f && (!q || o.id.toLowerCase().includes(q) || o.userName?.toLowerCase().includes(q) || o.userPhone?.includes(q));
    });
  }, [data, filter, search]);

  return (
    <>
      <PageHeader title="Orders" subtitle={`${data.length} orders · new orders appear automatically`} right={<Live />} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onChange={setFilter} options={FILTERS} />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order ID, name, phone" className="mb-4 w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500" />
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((o) => (
              <tr key={o.id} onClick={() => router.push(`/orders?id=${o.id}`)} className={`cursor-pointer hover:bg-slate-50 ${fresh.has(o.id) ? 'row-new' : ''}`}>
                <td className="px-4 py-3 font-mono font-semibold">{o.id}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{o.userName}</p>
                  <p className="text-xs text-slate-500">{title(o.role)}{o.businessName ? ` · ${o.businessName}` : ''}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{o.items?.reduce((a, i) => a + i.qty, 0)} units{o.isBulk ? ' · bulk' : ''}</td>
                <td className="px-4 py-3 font-semibold">{inr(o.total)}</td>
                <td className="px-4 py-3"><Badge status={o.paymentStatus} /></td>
                <td className="px-4 py-3"><Badge status={o.orderStatus} /></td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !list.length && <Empty>No orders match this filter</Empty>}
      </Card>
      <OrderDrawer order={selected} onClose={() => router.push('/orders')} />
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersView />
    </Suspense>
  );
}
