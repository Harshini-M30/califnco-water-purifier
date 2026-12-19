'use client';
import { useState } from 'react';
import { Check, Users } from 'lucide-react';
import { Badge, Empty, PageHeader, Table, Tabs, Toolbar } from '@/components/ui';
import { fmtDate, matches, useLiveCollection, useUrlSearch } from '@/lib/client';

export default function UsersPage() {
  const { data, loading } = useLiveCollection('users');
  const [role, setRole] = useState('all');
  const [search, setSearch] = useUrlSearch();
  const list = data.filter((u) => (search.trim() ? matches(search, u.name, u.email, u.phone, u.businessName) : role === 'all' || u.role === role));
  const count = (r) => data.filter((u) => u.role === r).length;

  return (
    <>
      <PageHeader title="Users" subtitle="Everyone registered in the mobile app." />
      <Toolbar search={search} onSearch={setSearch} placeholder="Name, email or phone">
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
      </Toolbar>
      <Table head={['Name', 'Email', 'Phone', 'Role', 'City', 'Referral code', 'Push alerts', 'Joined']} empty={!loading && !list.length && <Empty icon={Users}>No users match.</Empty>}>
            {list.map((u) => (
              <tr key={u.id} className="transition hover:bg-brand-soft/50">
                <td className="px-4 py-3 font-medium">{u.name}{u.businessName ? <span className="block text-xs text-slate-500">{u.businessName}</span> : null}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">{u.phone || '—'}</td>
                <td className="px-4 py-3"><Badge status={u.role} />{u.role === 'dealer' && <span className="ml-1"><Badge status={u.dealerStatus} /></span>}</td>
                <td className="px-4 py-3 text-slate-500">{u.address?.city || u.city || '—'}</td>
                <td className="px-4 py-3 font-mono text-xs">{u.referralCode || '—'}{u.referredBy ? <span className="block text-slate-400">via {u.referredBy}</span> : null}</td>
                <td className="px-4 py-3">{u.pushToken ? <Check aria-label="On" className="h-4 w-4 text-emerald-700" /> : 'Off'}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(u.createdAt)}</td>
              </tr>
            ))}
          </Table>
    </>
  );
}
