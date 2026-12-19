'use client';
// Auth gate, sidebar and top bar. Only users whose Firestore profile has role "admin" get in;
// Firestore rules enforce the same thing on every read/write.
import { createContext, Suspense, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { inr, useLiveCollection } from '@/lib/client';
import GlobalSearch from './GlobalSearch';
import { Bell, Droplets, LayoutDashboard, LogOut, Menu, Package, Receipt, ShoppingBag, Store, Users, Wrench, X } from 'lucide-react';

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: Receipt },
  { href: '/dealers', label: 'Dealers', icon: Store },
  { href: '/service', label: 'Service Desk', icon: Wrench },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/customers', label: 'Users', icon: Users },
];

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.start();
    o.stop(ctx.currentTime + 0.4);
  } catch {}
}

/** Shows a toast whenever a newly paid order arrives (realtime, no refresh). */
function useNewOrderToasts(enabled) {
  const [toasts, setToasts] = useState([]);
  const seen = useRef(null);
  useEffect(() => {
    if (!enabled) return;
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(20));
    return onSnapshot(q, (snap) => {
      const paid = snap.docs.filter((d) => d.data().paymentStatus === 'paid').map((d) => d.id);
      if (seen.current === null) {
        seen.current = new Set(paid);
        return;
      }
      snap.docs.forEach((d) => {
        const o = d.data();
        if (o.paymentStatus === 'paid' && !seen.current.has(d.id)) {
          seen.current.add(d.id);
          beep();
          const t = { id: d.id, text: `New ${o.isBulk ? 'bulk ' : ''}order #${d.id} · ${o.userName} · ${inr(o.total)}` };
          setToasts((ts) => [...ts, t]);
          setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 7000);
        }
      });
    });
  }, [enabled]);
  return toasts;
}


const isActive = (href, pathname) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
const ROW = 48; // sidebar row height, also the step of the sliding highlight

function Sidebar({ admin, pathname, counts, onNavigate }) {
  const active = NAV.findIndex((n) => isActive(n.href, pathname));
  return (
    <div className="flex h-full w-64 flex-col overflow-y-auto bg-gradient-to-b from-navy to-navy-deep text-slate-300">
      <div className="flex items-center gap-3 px-6 py-6">
        <span className="float flex h-11 w-11 items-center justify-center rounded-2xl bg-gold text-navy"><Droplets className="h-6 w-6" /></span>
        <div>
          <p className="text-base font-extrabold text-white">Califnco</p>
          <p className="text-[13px] text-slate-400">Admin panel</p>
        </div>
      </div>
      <nav aria-label="Main" className="relative mt-2 flex-1 px-3">
        {active >= 0 && (
          <span aria-hidden className="absolute inset-x-3 top-0 rounded-xl bg-brand transition-transform duration-300 ease-out" style={{ height: ROW - 4, transform: `translateY(${active * ROW}px)` }} />
        )}
        {NAV.map((n, i) => (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            aria-current={i === active ? 'page' : undefined}
            style={{ height: ROW - 4, marginBottom: 4 }}
            className={`relative flex items-center gap-3 rounded-xl px-4 text-sm font-semibold transition-colors ${i === active ? 'text-white' : 'hover:bg-white/5 hover:text-white'}`}
          >
            <n.icon className="h-[18px] w-[18px]" />
            <span className="flex-1">{n.label}</span>
            {counts[n.href] > 0 && <span className="min-w-6 rounded-full bg-gold px-1.5 py-0.5 text-center text-xs font-bold text-navy">{counts[n.href]}</span>}
          </Link>
        ))}
      </nav>
      <div className="m-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-navy">{admin.name?.[0]?.toUpperCase() || 'A'}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
          <p className="truncate text-xs text-slate-400">{admin.email}</p>
        </div>
        <button onClick={() => signOut(auth)} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/** Bell with everything that is waiting for the admin. */
function Alerts({ counts }) {
  const [open, setOpen] = useState(false);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const rows = [
    { href: '/orders', icon: Receipt, text: 'new orders to confirm' },
    { href: '/dealers', icon: Store, text: 'dealers waiting for approval' },
    { href: '/service', icon: Wrench, text: 'service visits to assign' },
  ].filter((r) => counts[r.href] > 0);
  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${total} items need attention`} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-navy transition hover:border-brand hover:text-brand">
        <Bell className="h-5 w-5" />
        {total > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-gold px-1 text-center text-[11px] font-bold leading-5 text-navy">{total}</span>}
      </button>
      {open && (
        <div className="toast-in absolute right-0 top-[calc(100%+8px)] z-40 w-72 rounded-2xl border border-line bg-white p-2 shadow-2xl">
          {rows.map((r) => (
            <Link key={r.href} href={r.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-brand-soft">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-soft text-navy"><r.icon className="h-4 w-4" /></span>
              {counts[r.href]} {r.text}
            </Link>
          ))}
          {!rows.length && <p className="px-3 py-6 text-center text-sm text-muted">Nothing is waiting for you.</p>}
        </div>
      )}
    </div>
  );
}

function Panel({ admin, children }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const toasts = useNewOrderToasts(true);
  const orders = useLiveCollection('orders');
  const dealers = useLiveCollection('dealers');
  const service = useLiveCollection('serviceBookings');
  const counts = {
    '/orders': orders.data.filter((o) => o.paymentStatus === 'paid' && o.orderStatus === 'placed').length,
    '/dealers': dealers.data.filter((d) => d.status === 'pending').length,
    '/service': service.data.filter((b) => b.status === 'requested').length,
  };

  return (
    <AdminContext.Provider value={{ admin, orders, dealers, service }}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden lg:block"><Sidebar admin={admin} pathname={pathname} counts={counts} /></aside>
      {menu && (
        <div className="fade-in fixed inset-0 z-50 bg-navy-deep/60 lg:hidden" onClick={() => setMenu(false)}>
          <div className="menu-in relative h-full w-64" onClick={(e) => e.stopPropagation()}>
            <Sidebar admin={admin} pathname={pathname} counts={counts} onNavigate={() => setMenu(false)} />
            <button onClick={() => setMenu(false)} aria-label="Close menu" className="absolute -right-12 top-5 rounded-full bg-white p-2 text-navy"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
          <button onClick={() => setMenu(true)} aria-label="Open menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-navy lg:hidden"><Menu className="h-5 w-5" /></button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-3">
            <Alerts counts={counts} />
          </div>
        </header>
        <main key={pathname} className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Suspense>{children}</Suspense></main>
      </div>

      <div className="fixed bottom-6 right-6 z-50 space-y-2" role="status">
        {toasts.map((t) => (
          <Link key={t.id} href={`/orders?id=${t.id}`} className="toast-in flex items-center gap-3 rounded-2xl bg-navy px-5 py-4 text-sm font-semibold text-white shadow-2xl">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-navy"><ShoppingBag className="h-5 w-5" /></span>
            {t.text}
          </Link>
        ))}
      </div>
    </AdminContext.Provider>
  );
}

export default function AdminShell({ children }) {
  const router = useRouter();
  const [admin, setAdmin] = useState(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        if (!u) {
          setAdmin(null);
          router.replace('/login');
          return;
        }
        const snap = await getDoc(doc(db, 'users', u.uid)).catch(() => null);
        if (snap?.data()?.role !== 'admin') {
          await signOut(auth);
          router.replace('/login?denied=1');
          return;
        }
        setAdmin({ uid: u.uid, ...snap.data() });
      }),
    [router],
  );

  if (!admin)
    return (
      <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center">
        <span className="float flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-gold"><Droplets className="h-8 w-8" /></span>
      </div>
    );
  return <Panel admin={admin}>{children}</Panel>;
}
