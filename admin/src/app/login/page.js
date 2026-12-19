'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Bell, Droplets, Eye, EyeOff, Receipt, Store } from 'lucide-react';

const EMPTY = { name: '', phone: '', email: '', password: '', accessCode: '' };
const BUBBLES = [[8, 46, 13, 0], [22, 24, 17, 5], [37, 70, 19, 2], [54, 30, 14, 8], [68, 54, 16, 4], [82, 22, 12, 1], [91, 62, 20, 9]]; // left %, size, seconds, delay

function Field({ label, hint, type = 'text', ...props }) {
  const [reveal, setReveal] = useState(false);
  const secret = type === 'password';
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <span className="flex h-12 items-center rounded-xl border border-line bg-canvas px-3.5 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
        <input {...props} type={secret && reveal ? 'text' : type} required className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
        {secret && (
          <button type="button" onClick={() => setReveal((r) => !r)} aria-label={reveal ? 'Hide password' : 'Show password'} className="p-1 text-muted hover:text-navy">
            {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </span>
      {hint && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

function LoginForm() {
  const router = useRouter();
  const denied = useSearchParams().get('denied');
  const [mode, setMode] = useState('in');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(denied ? 'This account is not an admin account.' : '');
  const [busy, setBusy] = useState(false);
  const creating = mode === 'up';
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (creating) {
        const res = await fetch('/api/auth/register-admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not create the account. Please try again.');
      }
      await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
      router.replace('/');
    } catch (err) {
      const known = {
        'auth/network-request-failed': 'No internet connection. Please try again.',
        'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
      };
      setError(known[err.code] || (err.code ? 'Email or password is incorrect.' : err.message));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rise w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy">{creating ? 'Create admin account' : 'Welcome back'}</h1>
      <p className="mt-1 text-sm text-muted">{creating ? 'New order emails are sent to the email you use here.' : 'Sign in to manage orders and dealers.'}</p>

      <div className="relative mt-6 grid grid-cols-2 rounded-xl bg-canvas p-1">
        <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-navy transition-transform duration-300 ease-out ${creating ? 'translate-x-full' : ''}`} />
        {[['in', 'Sign in'], ['up', 'Create account']].map(([m, label]) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(''); }} className={`relative h-10 rounded-lg text-sm font-semibold transition-colors ${mode === m ? 'text-white' : 'text-slate-600'}`}>{label}</button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {creating && (
          <div className="toast-in grid gap-4 sm:grid-cols-2">
            <Field label="Full name" autoComplete="name" {...bind('name')} />
            <Field label="Mobile number" type="tel" autoComplete="tel-national" {...bind('phone')} />
          </div>
        )}
        <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
        <Field label="Password" type="password" minLength={creating ? 8 : undefined} hint={creating ? 'At least 8 characters' : undefined} autoComplete={creating ? 'new-password' : 'current-password'} {...bind('password')} />
        {creating && <div className="toast-in"><Field label="Admin access code" hint="Ask the store owner for this code." autoComplete="off" {...bind('accessCode')} /></div>}
      </div>

      {error && <p role="alert" className="toast-in mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <button disabled={busy} className="mt-6 h-12 w-full rounded-xl bg-gold font-bold text-navy transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60">
        {busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}
      </button>
    </form>
  );
}

// Shown only when the email and password are set in the environment. All values are public to anyone who opens this page.
const DEMO = { email: process.env.NEXT_PUBLIC_DEMO_EMAIL, password: process.env.NEXT_PUBLIC_DEMO_PASSWORD, accessCode: process.env.NEXT_PUBLIC_DEMO_ACCESS_CODE };

function DemoLogin({ className = '' }) {
  if (!DEMO.email || !DEMO.password) return null;
  return (
    <div className={`w-full max-w-md rounded-2xl border border-white/15 bg-white/10 p-5 text-white ${className}`}>
      <p className="text-sm font-bold text-gold">Demo admin login</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
        <dt className="text-slate-300">Email</dt>
        <dd className="select-all break-all font-semibold">{DEMO.email}</dd>
        <dt className="text-slate-300">Password</dt>
        <dd className="select-all break-all font-semibold">{DEMO.password}</dd>
        {DEMO.accessCode && (
          <>
            <dt className="text-slate-300">Access code</dt>
            <dd className="select-all break-all font-semibold">{DEMO.accessCode}</dd>
          </>
        )}
      </dl>
      {DEMO.accessCode && <p className="mt-3 text-[13px] text-slate-300">The access code is only needed to create a new admin account.</p>}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-navy-deep via-navy to-[#0e4da4] p-4 sm:p-8">
      <div aria-hidden className="absolute inset-0">
        {BUBBLES.map(([left, size, seconds, delay]) => (
          <span key={left} className="bubble" style={{ left: `${left}%`, width: size, height: size, animationDuration: `${seconds}s`, animationDelay: `-${delay}s` }} />
        ))}
      </div>
      <div className="relative grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="rise hidden text-white lg:block">
          <span className="float flex h-16 w-16 items-center justify-center rounded-2xl bg-gold text-navy"><Droplets className="h-8 w-8" /></span>
          <p className="mt-8 text-4xl font-extrabold leading-tight tracking-tight">Run your whole water purifier store from here.</p>
          <ul className="mt-8 space-y-4 text-slate-200">
            {[[Receipt, 'Orders appear live, without a refresh'], [Store, 'Approve dealers for wholesale prices'], [Bell, 'Customers hear about every update']].map(([Icon, text], i) => (
              <li key={text} className="rise flex items-center gap-3" style={{ '--i': i + 2 }}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-gold"><Icon className="h-5 w-5" /></span>
                {text}
              </li>
            ))}
          </ul>
          <DemoLogin className="mt-8" />
        </div>
        <div className="flex flex-col items-center gap-5"><Suspense><LoginForm /></Suspense><DemoLogin className="lg:hidden" /></div>
      </div>
    </div>
  );
}
