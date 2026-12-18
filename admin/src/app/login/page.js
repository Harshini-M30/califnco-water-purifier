'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

function LoginForm() {
  const router = useRouter();
  const denied = useSearchParams().get('denied');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(denied ? 'This account does not have admin access.' : '');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace('/');
    } catch {
      setError('Invalid email or password.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-400 text-2xl">💧</div>
        <div>
          <h1 className="text-xl font-bold">Califnco Admin</h1>
          <p className="text-sm text-slate-500">Sign in to manage orders</p>
        </div>
      </div>
      <label className="mb-1 block text-sm font-medium text-slate-600">Email</label>
      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" placeholder="admin@califnco.com" />
      <label className="mb-1 block text-sm font-medium text-slate-600">Password</label>
      <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" placeholder="••••••••" />
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-sky-600 py-2.5 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60">
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-600 via-sky-700 to-teal-500 p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
