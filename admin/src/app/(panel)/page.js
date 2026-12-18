'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { Badge, Card, Live, PageHeader, Stat } from '@/components/ui';
import { fmtDate, inr, toDate, useLiveCollection } from '@/lib/client';
import { Clock, IndianRupee, ShoppingCart, Store } from 'lucide-react';

export default function Dashboard() {
  const orders = useLiveCollection('orders');
  const dealers = useLiveCollection('dealers');
  const service = useLiveCollection('serviceBookings');

  const s = useMemo(() => {
    const paid = orders.data.filter((o) => o.paymentStatus === 'paid');
    const today = new Date().toDateString();
    const last7 = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toDateString();
      return {
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        value: paid.filter((o) => toDate(o.createdAt)?.toDateString() === key).reduce((a, o) => a + o.total, 0),
      };
    });
    return {
      revenue: paid.reduce((a, o) => a + o.total, 0),
      todayRevenue: paid.filter((o) => toDate(o.createdAt)?.toDateString() === today).reduce((a, o) => a + o.total, 0),
      paidCount: paid.length,
      bulk: paid.filter((o) => o.isBulk).length,
      toShip: paid.filter((o) => ['placed', 'confirmed'].includes(o.orderStatus)).length,
      pendingDealers: dealers.data.filter((d) => d.status === 'pending').length,
      openService: service.data.filter((b) => !['completed', 'cancelled'].includes(b.status)).length,
      last7,
      recent: orders.data.slice(0, 8),
    };
  }, [orders.data, dealers.data, service.data]);

  const max = Math.max(1, ...s.last7.map((d) => d.value));

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Everything happening across the Califnco app, in real time." right={<Live />} />
      {orders.error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{orders.error}</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total revenue" value={inr(s.revenue)} hint={`${inr(s.todayRevenue)} today`} icon={IndianRupee} tone="green" />
        <Stat label="Paid orders" value={s.paidCount} hint={`${s.bulk} bulk dealer orders`} icon={ShoppingCart} tone="blue" />
        <Stat label="To process" value={s.toShip} hint="Placed / confirmed" icon={Clock} tone="amber" />
        <Stat label="Pending dealers" value={s.pendingDealers} hint={`${s.openService} open service requests`} icon={Store} tone="violet" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <h2 className="font-semibold">Revenue · last 7 days</h2>
          <div className="mt-6 flex h-44 items-end gap-3">
            {s.last7.map((d) => (
              <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-teal-400 transition-all" style={{ height: `${Math.max(4, (d.value / max) * 150)}px` }} title={inr(d.value)} />
                <span className="text-xs text-slate-500">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold">Latest orders</h2>
            <Link href="/orders" className="text-sm font-semibold text-sky-600">View all →</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {s.recent.map((o) => (
              <Link key={o.id} href={`/orders?id=${o.id}`} className="flex items-center gap-4 px-6 py-3 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold">#{o.id}</p>
                  <p className="truncate text-xs text-slate-500">{o.userName} · {o.items?.length} item(s) · {fmtDate(o.createdAt)}</p>
                </div>
                <Badge status={o.role} />
                <Badge status={o.paymentStatus === 'paid' ? o.orderStatus : o.paymentStatus}>
                  {o.paymentStatus === 'paid' ? undefined : `Payment ${o.paymentStatus}`}
                </Badge>
                <p className="w-24 text-right font-semibold">{inr(o.total)}</p>
              </Link>
            ))}
            {!s.recent.length && <p className="px-6 py-10 text-center text-sm text-slate-400">No orders yet</p>}
          </div>
        </Card>
      </div>
    </>
  );
}
