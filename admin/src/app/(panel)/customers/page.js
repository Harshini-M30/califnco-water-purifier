'use client';
import { useState } from 'react';
import { Badge, Card, PageHeader, Tabs } from '@/components/ui';
import { fmtDate, useLiveCollection } from '@/lib/client';

export default function UsersPage() {
  const { data } = useLiveCollection('users');
  const [role, setRole] = useState('all');
  const list = data.filter((u) => role === 'all' || u.role === role);
  const count = (r) => data.filter((u) => u.role === r).length;

  return (
    <>
      <PageHeader title="Users" subtitle="Everyone registered in the mobile app." />
      <Tabs
        value={role}
        onChange={setRole}
        options={[
          { value: 'all', label: `All (${data.length})` },
          { value: 'customer', label: `Customers (${count('customer')})` },
          { value: 'dealer', label: `Dealers (${count('dealer')})` },
          { value: 'admin', label: `Admins (${count('admin')})` },
        ]}
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Referral</th>
              <th className="px-4 py-3">Push</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{u.name}{u.businessName ? <span className="block text-xs text-slate-500">{u.businessName}</span> : null}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">{u.phone || '—'}</td>
                <td className="px-4 py-3"><Badge status={u.role} />{u.role === 'dealer' && <span className="ml-1"><Badge status={u.dealerStatus} /></span>}</td>
                <td className="px-4 py-3 text-slate-500">{u.address?.city || u.city || '—'}</td>
                <td className="px-4 py-3 font-mono text-xs">{u.referralCode || '—'}{u.referredBy ? <span className="block text-slate-400">via {u.referredBy}</span> : null}</td>
                <td className="px-4 py-3">{u.pushToken ? '✅' : '—'}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
