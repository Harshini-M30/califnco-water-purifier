'use client';
import { useState } from 'react';
import { Wrench } from 'lucide-react';
import { Badge, Button, Card, Empty, Live, Notice, PageHeader, Tabs, Toolbar } from '@/components/ui';
import { adminApi, fmtDate, matches, title, useLiveCollection, useUrlSearch } from '@/lib/client';

const NEXT = { requested: 'assigned', assigned: 'in_progress', in_progress: 'completed' };
const TECHS = ['Ravi Kumar', 'Suresh M', 'Priya S', 'Arun Raj'];

export default function ServiceDesk() {
  const { data, loading, error } = useLiveCollection('serviceBookings');
  const [filter, setFilter] = useState('open');
  const [search, setSearch] = useUrlSearch();
  const [tech, setTech] = useState({});
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');

  const update = async (b, status) => {
    const technician = tech[b.id] || b.technician || '';
    if (status === 'assigned' && !technician) return setMsg('Pick a technician first.');
    setBusy(b.id + status);
    setMsg('');
    try {
      await adminApi('/api/admin/service/update', { id: b.id, status, technician });
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(null);
    }
  };

  const open = data.filter((b) => !['completed', 'cancelled'].includes(b.status));
  const list = search.trim()
    ? data.filter((b) => matches(search, b.id.slice(0, 6), b.serviceType, b.userName, b.phone, b.technician))
    : filter === 'open' ? open : data.filter((b) => filter === 'all' || b.status === filter);

  return (
    <>
      <PageHeader title="Service Desk" subtitle="Installation, repair, filter change and AMC requests from the app." right={<Live />} />
      <Toolbar search={search} onSearch={setSearch} placeholder="Ref, customer or technician">
      <Tabs
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'open', label: `Open (${open.length})` },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
          { value: 'all', label: `All (${data.length})` },
        ]}
      />
      </Toolbar>
      <Notice tone="error">{msg}</Notice>
      <Notice tone="error">{error}</Notice>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((b, i) => (
          <div key={b.id} className="rise" style={{ '--i': Math.min(i, 8) }}>
          <Card className="lift h-full p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-lg font-semibold">{b.serviceType}</p>
                <p className="text-[13px] text-muted">Ref {b.id.slice(0, 6).toUpperCase()}</p>
              </div>
              <Badge status={b.status} />
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <p><span className="text-slate-400">Customer:</span> {b.userName} ({title(b.role)}) · {b.phone}</p>
              <p><span className="text-slate-400">Visit:</span> {b.date} · {b.slot}</p>
              {b.productName && <p><span className="text-slate-400">Product:</span> {b.productName}</p>}
              <p className="text-slate-600"><span className="text-slate-400">Address:</span> {b.address}</p>
              {b.notes && <p className="rounded-lg bg-slate-50 p-2 text-slate-600">“{b.notes}”</p>}
              {b.technician && <p><span className="text-slate-400">Technician:</span> <b>{b.technician}</b></p>}
              <p className="text-xs text-slate-400">Requested {fmtDate(b.createdAt)}</p>
            </div>
            {b.status === 'requested' && (
              <select
                value={tech[b.id] || ''}
                onChange={(e) => setTech((t) => ({ ...t, [b.id]: e.target.value }))}
                className="mt-4 w-full h-11 rounded-xl border border-line bg-canvas px-3 text-sm"
              >
                <option value="">Assign technician…</option>
                {TECHS.map((t) => <option key={t}>{t}</option>)}
              </select>
            )}
            {NEXT[b.status] && (
              <div className="mt-3 flex gap-2">
                <Button className="flex-1" loading={busy === b.id + NEXT[b.status]} onClick={() => update(b, NEXT[b.status])}>
                  Mark {title(NEXT[b.status])}
                </Button>
                <Button variant="ghost" loading={busy === b.id + 'cancelled'} onClick={() => update(b, 'cancelled')}>Cancel</Button>
              </div>
            )}
          </Card>
          </div>
        ))}
      </div>
      {!loading && !list.length && <Empty icon={Wrench}>No service visits here.</Empty>}
    </>
  );
}
