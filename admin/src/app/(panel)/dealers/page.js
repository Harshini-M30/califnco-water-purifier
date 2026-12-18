'use client';
import { useState } from 'react';
import { Badge, Button, Card, Empty, Live, PageHeader, Tabs } from '@/components/ui';
import { adminApi, fmtDate, useLiveCollection } from '@/lib/client';

export default function DealersPage() {
  const { data, loading, error } = useLiveCollection('dealers');
  const [filter, setFilter] = useState('pending');
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');

  const decide = async (d, decision) => {
    let reason = '';
    if (decision === 'rejected') {
      reason = window.prompt(`Reason for rejecting ${d.businessName}? (optional)`) ?? null;
      if (reason === null) return;
    }
    setBusy(d.id + decision);
    setMsg('');
    try {
      await adminApi('/api/admin/dealers/decision', { uid: d.id, decision, reason });
      setMsg(`${d.businessName} ${decision}. Dealer notified by push, SMS and email.`);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(null);
    }
  };

  const count = (s) => data.filter((d) => d.status === s).length;
  const list = data.filter((d) => filter === 'all' || d.status === filter);

  return (
    <>
      <PageHeader title="Dealers" subtitle="Approve dealers to unlock wholesale pricing in their app." right={<Live />} />
      <Tabs
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'pending', label: `Pending (${count('pending')})` },
          { value: 'approved', label: `Approved (${count('approved')})` },
          { value: 'rejected', label: `Rejected (${count('rejected')})` },
          { value: 'all', label: `All (${data.length})` },
        ]}
      />
      {msg && <p className="mb-4 rounded-lg bg-sky-50 p-3 text-sm text-sky-700">{msg}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((d) => (
          <Card key={d.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{d.businessName}</p>
                <p className="text-sm text-slate-500">{d.name}</p>
              </div>
              <Badge status={d.status} />
            </div>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="w-16 text-slate-400">Email</dt><dd className="truncate">{d.email}</dd></div>
              <div className="flex gap-2"><dt className="w-16 text-slate-400">Phone</dt><dd>{d.phone}</dd></div>
              <div className="flex gap-2"><dt className="w-16 text-slate-400">City</dt><dd>{d.city}, {d.state}</dd></div>
              <div className="flex gap-2"><dt className="w-16 text-slate-400">GSTIN</dt><dd className="font-mono">{d.gstin || '—'}</dd></div>
              <div className="flex gap-2"><dt className="w-16 text-slate-400">Applied</dt><dd>{fmtDate(d.createdAt)}</dd></div>
              {d.decidedBy && <div className="flex gap-2"><dt className="w-16 text-slate-400">By</dt><dd className="truncate">{d.decidedBy} · {fmtDate(d.decidedAt)}</dd></div>}
              {d.rejectionReason && <div className="flex gap-2"><dt className="w-16 text-slate-400">Reason</dt><dd>{d.rejectionReason}</dd></div>}
            </dl>
            {d.status === 'pending' && (
              <div className="mt-5 flex gap-2">
                <Button variant="success" className="flex-1" loading={busy === d.id + 'approved'} onClick={() => decide(d, 'approved')}>✓ Approve</Button>
                <Button variant="danger" className="flex-1" loading={busy === d.id + 'rejected'} onClick={() => decide(d, 'rejected')}>✕ Reject</Button>
              </div>
            )}
          </Card>
        ))}
      </div>
      {!loading && !list.length && <Empty>No {filter} dealers</Empty>}
    </>
  );
}
