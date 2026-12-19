'use client';
// Search box in the top bar: looks through orders, products, dealers, users and service
// requests as you type. Enter opens the highlighted result; Ctrl+K jumps to the box.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Package, Receipt, Search, Store, Users, Wrench, X } from 'lucide-react';
import { inr, matches, title, useLiveCollection } from '@/lib/client';

const PER_GROUP = 4;

export default function GlobalSearch() {
  const router = useRouter();
  const input = useRef(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false); // nothing is downloaded until the box is first used
  const [at, setAt] = useState(0);

  const orders = useLiveCollection('orders', { enabled: used });
  const products = useLiveCollection('products', { order: 'sortOrder', max: 500, enabled: used });
  const dealers = useLiveCollection('dealers', { enabled: used });
  const users = useLiveCollection('users', { enabled: used });
  const service = useLiveCollection('serviceBookings', { enabled: used });
  const loading = [orders, products, dealers, users, service].some((c) => c.loading);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    if (!text.trim()) return [];
    const find = (group, icon, list, fields, row) =>
      list.filter((x) => matches(text, ...fields(x))).slice(0, PER_GROUP).map((x) => ({ key: group + x.id, group, icon, ...row(x) }));
    const to = (path, q) => `${path}?q=${encodeURIComponent(q)}`;
    return [
      ...find('Orders', Receipt, orders.data, (o) => [o.id, o.userName, o.userPhone, o.userEmail, o.businessName], (o) => ({ name: `#${o.id}`, note: `${o.userName}, ${inr(o.total)}`, href: `/orders?id=${o.id}` })),
      ...find('Products', Package, products.data, (p) => [p.name, p.category], (p) => ({ name: p.name, note: `${inr(p.price)}, ${p.stock} in stock`, image: p.imageUrl, href: to('/products', p.name) })),
      ...find('Dealers', Store, dealers.data, (d) => [d.businessName, d.name, d.email, d.phone, d.city], (d) => ({ name: d.businessName, note: `${d.name}, ${title(d.status)}`, href: to('/dealers', d.businessName) })),
      ...find('Users', Users, users.data, (u) => [u.name, u.email, u.phone], (u) => ({ name: u.name, note: u.email, href: to('/customers', u.email) })),
      ...find('Service', Wrench, service.data, (b) => [b.serviceType, b.userName, b.phone, b.technician, b.id.slice(0, 6)], (b) => ({ name: b.serviceType, note: `${b.userName}, ${b.date}`, href: to('/service', b.id.slice(0, 6)) })),
    ];
  }, [text, orders.data, products.data, dealers.data, users.data, service.data]);

  const active = Math.min(at, Math.max(0, results.length - 1));
  const go = (r) => {
    if (!r) return;
    setOpen(false);
    setText('');
    input.current?.blur();
    router.push(r.href);
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length) setAt((active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (e.key === 'Enter') go(results[active]);
    else if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    }
  };

  return (
    <div className="relative min-w-0 max-w-xl flex-1" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <div className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-canvas px-3.5 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
        <Search className="h-[18px] w-[18px] shrink-0 text-muted" />
        <input
          ref={input}
          value={text}
          onChange={(e) => { setText(e.target.value); setAt(0); setOpen(true); }}
          onFocus={() => { setUsed(true); setOpen(true); }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open && !!text.trim()}
          aria-controls="search-results"
          aria-activedescendant={results.length ? `search-${active}` : undefined}
          aria-label="Search orders, products, dealers and users"
          placeholder="Search orders, products, dealers…"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
        {text ? (
          <button onClick={() => { setText(''); input.current?.focus(); }} aria-label="Clear search" className="rounded p-1 text-muted hover:text-navy"><X className="h-4 w-4" /></button>
        ) : (
          <kbd className="hidden rounded-md border border-line bg-white px-1.5 py-0.5 text-[11px] font-semibold text-muted lg:block">Ctrl K</kbd>
        )}
      </div>

      {open && !!text.trim() && (
        <div id="search-results" role="listbox" className="toast-in absolute inset-x-0 top-[calc(100%+8px)] z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-2xl">
          {results.map((r, i) => (
            <div key={r.key}>
              {r.group !== results[i - 1]?.group && <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{r.group}</p>}
              <button
                id={`search-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setAt(i)}
                onClick={() => go(r)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${i === active ? 'bg-brand-soft' : ''}`}
              >
                {r.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={r.image} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-line bg-white object-contain" />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-brand"><r.icon className="h-4 w-4" /></span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-navy">{r.name}</span>
                  <span className="block truncate text-xs text-muted">{r.note}</span>
                </span>
              </button>
            </div>
          ))}
          {!results.length && <p className="px-3 py-6 text-center text-sm text-muted">{loading ? 'Searching…' : `Nothing found for “${text.trim()}”`}</p>}
        </div>
      )}
    </div>
  );
}
