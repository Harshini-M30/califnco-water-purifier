'use client';
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { title } from '@/lib/client';

const BLUE = 'bg-blue-50 text-blue-700';
const AMBER = 'bg-amber-50 text-amber-800';
const GREEN = 'bg-emerald-50 text-emerald-700';
const RED = 'bg-red-50 text-red-700';
const INDIGO = 'bg-indigo-50 text-indigo-700';
const STATUS = {
  placed: BLUE, requested: BLUE, customer: BLUE,
  confirmed: INDIGO, assigned: INDIGO, admin: INDIGO,
  shipped: AMBER, pending: AMBER, in_progress: AMBER,
  delivered: GREEN, paid: GREEN, approved: GREEN, completed: GREEN,
  cancelled: RED, failed: RED, rejected: RED,
  dealer: 'bg-teal-50 text-teal-700',
};

export function Badge({ status, children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[status] || 'bg-slate-100 text-slate-700'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children || title(status)}
    </span>
  );
}

export function Card({ className = '', children, ...props }) {
  return (
    <div {...props} className={`rounded-2xl border border-line bg-white shadow-[0_10px_30px_-18px_rgba(11,37,69,0.25)] ${className}`}>
      {children}
    </div>
  );
}

/** Counts up to the number when it first appears and whenever it changes. */
function useCountUp(target) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let frame;
    let from = null;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 800);
      setN((cur) => {
        from ??= cur;
        return t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3);
      });
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return n;
}

export function Stat({ label, value, format = (n) => Math.round(n).toLocaleString('en-IN'), hint, icon: Icon, tone = 'blue', index = 0 }) {
  const shown = useCountUp(value);
  const tones = { blue: 'bg-brand text-white', navy: 'bg-navy text-white', gold: 'bg-gold text-navy', soft: 'bg-brand-soft text-brand' };
  return (
    <div className="rise h-full" style={{ '--i': index }}>
      <Card className="lift h-full p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-muted">{label}</p>
          <div className={`float flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`} style={{ '--i': index }}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-1 text-xl font-extrabold tracking-tight text-navy sm:text-[28px]">{format(shown)}</p>
        <p className="mt-1 text-[13px] text-muted">{hint}</p>
      </Card>
    </div>
  );
}

export function Button({ variant = 'primary', className = '', loading, children, ...props }) {
  const styles = {
    primary: 'bg-brand text-white hover:bg-[#0b59c4]',
    success: 'bg-emerald-700 text-white hover:bg-emerald-800',
    danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
    ghost: 'border border-line bg-white text-slate-700 hover:bg-canvas',
  }[variant];
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-50 ${styles} ${className}`}
    >
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function PageHeader({ title: t, subtitle, right }) {
  return (
    <div className="rise mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-navy">{t}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Tabs({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`min-h-9 rounded-full border px-4 py-1.5 text-sm font-semibold transition active:scale-95 ${
            value === o.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-slate-600 hover:border-brand hover:text-brand'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Row above a list: filters on the left, search field on the right. */
export function Toolbar({ children, search, onSearch, placeholder }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-center justify-between gap-3" style={{ '--i': 1 }}>
      {children}
      <label className="flex h-11 w-full items-center gap-2 rounded-xl border border-line bg-white px-3 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 sm:w-72">
        <Search className="h-4 w-4 shrink-0 text-muted" />
        <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        {search && <button onClick={() => onSearch('')} aria-label="Clear search" className="rounded p-1 text-muted hover:text-navy"><X className="h-4 w-4" /></button>}
      </label>
    </div>
  );
}

export function Table({ head, children, empty }) {
  return (
    <div className="rise" style={{ '--i': 2 }}>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-[#f7fafe] text-[13px] text-muted">
            <tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">{children}</tbody>
        </table>
        {empty}
      </Card>
    </div>
  );
}

export function Notice({ tone = 'info', children }) {
  if (!children) return null;
  return <p role="status" className={`toast-in mb-4 rounded-xl px-4 py-3 text-sm font-medium ${tone === 'error' ? 'bg-red-50 text-red-700' : 'bg-brand-soft text-navy'}`}>{children}</p>;
}

export function Empty({ icon: Icon, children }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-muted">
      {Icon && <span className="float flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Icon className="h-6 w-6" /></span>}
      {children}
    </div>
  );
}

export function Live() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      Live
    </span>
  );
}
