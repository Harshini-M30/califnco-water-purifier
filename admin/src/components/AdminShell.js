'use client';
// Auth gate + sidebar. Only users whose Firestore profile has role "admin" get in;
// Firestore rules enforce the same thing on every read/write.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { inr } from '@/lib/client';

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

const NAV = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/orders', label: 'Orders', icon: '🧾' },
  { href: '/dealers', label: 'Dealers', icon: '🏪' },
  { href: '/service', label: 'Service Desk', icon: '🛠️' },
  { href: '/products', label: 'Products', icon: '💧' },
  { href: '/customers', label: 'Users', icon: '👥' },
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

export default function AdminShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState({ loading: true, admin: null, error: null });
  const toasts = useNewOrderToasts(Boolean(state.admin));

  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        if (!u) {
          setState({ loading: false, admin: null });
          router.replace('/login');
          return;
        }
        const snap = await getDoc(doc(db, 'users', u.uid)).catch(() => null);
        if (snap?.data()?.role !== 'admin') {
          await signOut(auth);
          router.replace('/login?denied=1');
          return;
        }
        setState({ loading: false, admin: { uid: u.uid, ...snap.data() } });
      }),
    [router],
  );

  if (state.loading || !state.admin)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
      </div>
    );

  return (
    <AdminContext.Provider value={state.admin}>
      <div className="flex min-h-screen">
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-slate-900 text-slate-200 md:flex">
          <div className="flex items-center gap-3 px-6 py-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-400 text-xl">💧</div>
            <div>
              <p className="font-bold text-white">Califnco</p>
              <p className="text-xs text-slate-400">Admin Panel</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3">
            {NAV.map((n) => {
              const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active ? 'bg-sky-600 text-white' : 'hover:bg-slate-800'
                  }`}
                >
                  <span>{n.icon}</span>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-slate-800 p-4">
            <p className="truncate text-sm font-semibold text-white">{state.admin.name}</p>
            <p className="truncate text-xs text-slate-400">{state.admin.email}</p>
            <button onClick={() => signOut(auth)} className="mt-3 text-xs font-semibold text-sky-400 hover:text-sky-300">
              Sign out →
            </button>
          </div>
        </aside>

        <div className="flex-1 md:ml-64">
          <div className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                {n.icon} {n.label}
              </Link>
            ))}
          </div>
          <main className="mx-auto max-w-7xl p-6 md:p-8">{children}</main>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 z-50 space-y-2">
        {toasts.map((t) => (
          <Link
            key={t.id}
            href={`/orders?id=${t.id}`}
            className="toast-in flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white shadow-2xl"
          >
            <span className="text-xl">🛒</span>
            {t.text}
          </Link>
        ))}
      </div>
    </AdminContext.Provider>
  );
}
