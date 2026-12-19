'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge, Card, Empty, Live, Notice, Stat } from '@/components/ui';
import { useAdmin } from '@/components/AdminShell';
import { fmtDate, inr, title, toDate } from '@/lib/client';
import { ArrowRight, Clock, Droplets, IndianRupee, Receipt, ShoppingCart, Store, Wrench } from 'lucide-react';

const compact = (n) => '₹' + Number(n).toLocaleString('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const STAGES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];

/** Rounds the axis maximum up to 1, 2, 2.5 or 5 × a power of ten. */
const niceMax = (n) => {
  if (n <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 2.5, 5, 10].find((m) => m * p >= n) * p;
};

function SalesChart({ days }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...days.map((d) => d.value)));
  const best = days.reduce((a, d, i) => (d.value > days[a].value ? i : a), 0);
  return (
    <div className="mt-6 flex gap-3">
      <div className="flex h-52 flex-col justify-between pb-7 text-right text-xs leading-none text-muted" aria-hidden>
        {[max, max / 2, 0].map((t) => <span key={t}>{compact(t)}</span>)}
      </div>
      <div className="relative h-52 flex-1" role="list" aria-label="Sales for the last 7 days">
        <div aria-hidden className="absolute inset-x-0 bottom-7 top-0 flex flex-col justify-between">
          {[0, 1, 2].map((i) => <span key={i} className="h-px bg-line" />)}
        </div>
        <div className="absolute inset-0 flex">
          {days.map((d, i) => {
            const height = `${(d.value / max) * 100}%`;
            return (
              <div
                key={d.key}
                role="listitem"
                tabIndex={0}
                aria-label={`${d.label}: ${inr(d.value)}, ${d.count} orders`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="flex flex-1 flex-col items-center rounded-lg"
              >
                <div className="relative flex w-full flex-1 items-end justify-center">
                  {d.value > 0 && (
                    <div className={`grow w-6 rounded-t bg-brand transition-opacity ${hover !== null && hover !== i ? 'opacity-40' : ''}`} style={{ '--i': i, height, flexGrow: 0 }} />
                  )}
                  {i === best && d.value > 0 && hover === null && (
                    <span className="absolute text-xs font-bold text-navy" style={{ bottom: `calc(${height} + 4px)` }}>{compact(d.value)}</span>
                  )}
                  {hover === i && (
                    <div className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-navy px-3 py-2 text-xs text-white shadow-xl" style={{ bottom: `min(calc(${height} + 8px), 130px)` }}>
                      <p className="font-bold">{inr(d.value)}</p>
                      <p className="text-slate-300">{d.count} {d.count === 1 ? 'order' : 'orders'}</p>
                    </div>
                  )}
                </div>
                <span className="flex h-7 items-end text-xs font-medium text-muted">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StageBars({ counts }) {
  const max = Math.max(1, ...counts.map((c) => c.value));
  return (
    <div className="mt-6 space-y-5">
      {counts.map((c, i) => (
        <div key={c.stage} className="grid grid-cols-[84px_1fr_32px] items-center gap-3 text-sm">
          <span className="text-muted">{title(c.stage)}</span>
          <span className="h-3 overflow-hidden rounded-r bg-brand-soft">
            {c.value > 0 && <span className="grow-x block h-full rounded-r bg-brand" style={{ '--i': i, width: `${(c.value / max) * 100}%` }} />}
          </span>
          <span className="text-right font-bold text-navy">{c.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { admin, orders, dealers, service } = useAdmin();

  const s = useMemo(() => {
    const paid = orders.data.filter((o) => o.paymentStatus === 'paid');
    const sum = (list) => list.reduce((a, o) => a + (o.total || 0), 0);
    const days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toDateString();
      const list = paid.filter((o) => toDate(o.createdAt)?.toDateString() === key);
      return { key, label: i === 6 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }), value: sum(list), count: list.length };
    });
    return {
      revenue: sum(paid),
      paid: paid.length,
      bulk: paid.filter((o) => o.isBulk).length,
      toShip: paid.filter((o) => ['placed', 'confirmed'].includes(o.orderStatus)).length,
      days,
      week: days.reduce((a, d) => a + d.value, 0),
      stages: STAGES.map((stage) => ({ stage, value: paid.filter((o) => o.orderStatus === stage).length })),
      recent: orders.data.slice(0, 6),
      pending: dealers.data.filter((d) => d.status === 'pending'),
      requests: service.data.filter((b) => b.status === 'requested'),
      openService: service.data.filter((b) => !['completed', 'cancelled'].includes(b.status)).length,
    };
  }, [orders.data, dealers.data, service.data]);

  const waiting = [
    ...s.pending.map((d) => ({ key: d.id, icon: Store, name: d.businessName, note: 'Dealer waiting for approval', href: '/dealers' })),
    ...s.requests.map((b) => ({ key: b.id, icon: Wrench, name: b.serviceType, note: `${b.userName}, ${b.date}`, href: '/service' })),
  ].slice(0, 5);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <section className="rise relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-r from-navy to-[#0e4da4] p-6 text-white sm:p-8">
        <Droplets aria-hidden className="float absolute -right-4 -top-6 h-48 w-48 text-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{greeting}, {admin.name?.split(' ')[0]}</h1>
            <p className="mt-2 text-slate-200">{s.toShip ? `${s.toShip} ${s.toShip === 1 ? 'order is' : 'orders are'} waiting to be shipped.` : 'No orders are waiting to be shipped.'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Live />
            <Link href="/orders" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-bold text-navy transition hover:brightness-105 active:scale-[0.97]">
              View orders <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <Notice tone="error">{orders.error}</Notice>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat index={0} label="Total sales" value={s.revenue} format={inr} hint={`${inr(s.days[6].value)} today`} icon={IndianRupee} tone="gold" />
        <Stat index={1} label="Paid orders" value={s.paid} hint={`${s.bulk} from dealers`} icon={ShoppingCart} tone="blue" />
        <Stat index={2} label="Waiting to ship" value={s.toShip} hint="Placed or confirmed" icon={Clock} tone="navy" />
        <Stat index={3} label="Dealers to approve" value={s.pending.length} hint={`${s.openService} open service ${s.openService === 1 ? 'visit' : 'visits'}`} icon={Store} tone="soft" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="rise xl:col-span-2" style={{ '--i': 4 }}>
          <Card className="h-full p-6">
            <h2 className="font-bold text-navy">Sales in the last 7 days</h2>
            <p className="mt-0.5 text-sm text-muted">{inr(s.week)} in paid orders</p>
            <SalesChart days={s.days} />
          </Card>
        </div>
        <div className="rise" style={{ '--i': 5 }}>
          <Card className="h-full p-6">
            <h2 className="font-bold text-navy">Paid orders by status</h2>
            <StageBars counts={s.stages} />
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="rise xl:col-span-2" style={{ '--i': 6 }}>
          <Card className="h-full overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="font-bold text-navy">Latest orders</h2>
              <Link href="/orders" className="text-sm font-semibold text-brand hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-line">
              {s.recent.map((o) => (
                <Link key={o.id} href={`/orders?id=${o.id}`} className="flex items-center gap-4 px-4 py-3.5 transition sm:px-6 hover:bg-brand-soft/50">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-navy">#{o.id}</p>
                    <p className="truncate text-[13px] text-muted">{o.userName}, {fmtDate(o.createdAt)}</p>
                  </div>
                  <div className="flex flex-col-reverse items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                  <Badge status={o.paymentStatus === 'paid' ? o.orderStatus : o.paymentStatus}>{o.paymentStatus === 'paid' ? undefined : `Payment ${o.paymentStatus}`}</Badge>
                  <p className="text-right font-bold text-navy sm:w-24">{inr(o.total)}</p>
                  </div>
                </Link>
              ))}
              {!orders.loading && !s.recent.length && <Empty icon={Receipt}>No orders yet. A new order shows up here the moment it is placed in the app.</Empty>}
            </div>
          </Card>
        </div>
        <div className="rise" style={{ '--i': 7 }}>
          <Card className="h-full overflow-hidden">
            <h2 className="border-b border-line px-6 py-4 font-bold text-navy">Needs your action</h2>
            {waiting.map((w) => (
              <Link key={w.key} href={w.href} className="flex items-center gap-3 px-6 py-3.5 transition hover:bg-brand-soft/50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-navy"><w.icon className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-navy">{w.name}</span>
                  <span className="block truncate text-[13px] text-muted">{w.note}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
            {!waiting.length && <Empty icon={Wrench}>No dealers or service visits are waiting.</Empty>}
          </Card>
        </div>
      </div>
    </>
  );
}
