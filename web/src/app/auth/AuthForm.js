'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { CATEGORIES, PORTAL_URL } from '@/lib/constants';

// Who is signing up. Customers are the main audience of this site; workers and contractors
// get an account here and then work in the Pehchaan Portal.
const ROLE_CARDS = [
  { role: 'CUSTOMER', icon: '🏠', title: 'Book workers', hint: 'For homes, shops and small jobs' },
  { role: 'WORKER', icon: '👷', title: "I'm a worker", hint: 'Get a Pehchaan ID and find jobs' },
];
const MORE_ROLES = [
  { role: 'CONTRACTOR', label: 'Contractor — run sites and a workforce' },
  { role: 'BUILDER', label: 'Builder — hire contractors for projects' },
];

export default function AuthForm({ initialMode, initialRole, next }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode); // login | signup
  const [form, setForm] = useState({
    role: initialRole,
    name: '',
    email: '',
    phone: '',
    password: '',
    aadhaar: '',
    category: CATEGORIES[0],
    dailyRate: '',
    companyName: '',
  });
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  const finish = (data) => {
    if (data.portalUrl) {
      // Workers and contractors work in the Pehchaan Portal; this route signs them in there.
      setRedirecting(true);
      window.location.assign(new URL(data.portalUrl, window.location.origin).toString());
      return;
    }
    router.replace(next || data.redirectTo || '/');
    router.refresh(); // re-render the server header with the new session
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res =
      mode === 'signup'
        ? await api('/api/auth/signup', {
            method: 'POST',
            body: {
              role: form.role,
              name: form.name,
              email: form.email,
              phone: form.phone,
              password: form.password,
              ...(form.role === 'WORKER' && { aadhaar: form.aadhaar, category: form.category, dailyRate: Number(form.dailyRate) }),
              ...((form.role === 'CONTRACTOR' || form.role === 'BUILDER') && { companyName: form.companyName }),
            },
          })
        : await api('/api/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });

    if (!res.ok) {
      setLoading(false);
      setError(res.error);
      return;
    }
    finish(res.data);
  };

  if (redirecting) {
    return (
      <div className="glass card" style={{ width: '100%', maxWidth: 440, textAlign: 'center' }}>
        <h2>Opening your Pehchaan Portal…</h2>
        <p>Your ID card, jobs, attendance and wages are there.</p>
      </div>
    );
  }

  const submitLabel =
    mode === 'login'
      ? 'Log in'
      : form.role === 'CUSTOMER'
        ? 'Create account & book'
        : form.role === 'WORKER'
          ? 'Sign up & apply for Pehchaan ID'
          : 'Create account';

  return (
    <div className="glass animate-fade-in-up" style={{ padding: '2.25rem', width: '100%', maxWidth: 500 }}>
      <span className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Join Pehchaan'}</span>
      <h1 style={{ fontSize: '1.9rem', margin: '0.4rem 0 0.3rem' }}>
        {mode === 'login' ? 'Log in to book trusted help' : 'Create your account'}
      </h1>
      <p style={{ marginBottom: '1.4rem' }}>
        {mode === 'login' ? 'Workers and contractors are taken to their portal after logging in.' : 'It takes less than a minute.'}
      </p>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')}>Log in</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} className={`tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => switchMode('signup')}>Sign up</button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <form onSubmit={submit} className="stack" style={{ gap: '1rem' }}>
        {mode === 'signup' && (
          <>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {ROLE_CARDS.map((c) => (
                <button
                  type="button"
                  key={c.role}
                  className={`service-tile ${form.role === c.role ? 'active' : ''}`}
                  aria-pressed={form.role === c.role}
                  onClick={() => setForm({ ...form, role: c.role })}
                >
                  <span className="service-icon" aria-hidden>{c.icon}</span>
                  <strong>{c.title}</strong>
                  <span>{c.hint}</span>
                </button>
              ))}
            </div>
            <div>
              <label className="label" htmlFor="role-more">Or sign up as a business</label>
              <select
                id="role-more"
                className="input"
                value={MORE_ROLES.some((r) => r.role === form.role) ? form.role : ''}
                onChange={(e) => e.target.value && setForm({ ...form, role: e.target.value })}
              >
                <option value="">—</option>
                {MORE_ROLES.map((r) => <option key={r.role} value={r.role}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="name">{form.role === 'CONTRACTOR' || form.role === 'BUILDER' ? 'Your name' : 'Full name'}</label>
              <input id="name" className="input" required minLength={2} value={form.name} onChange={set('name')} />
            </div>
          </>
        )}

        {mode === 'signup' && form.role === 'WORKER' && (
          <>
            <div>
              <label className="label" htmlFor="aadhaar">Aadhaar number</label>
              <input id="aadhaar" className="input" inputMode="numeric" required pattern="[0-9 ]{12,14}" placeholder="12-digit Aadhaar" value={form.aadhaar} onChange={set('aadhaar')} />
              <p className="field-hint">Used only for your background check. We store just the last 4 digits.</p>
            </div>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label className="label" htmlFor="category">Work category</label>
                <select id="category" className="input" value={form.category} onChange={set('category')}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label className="label" htmlFor="dailyRate">Daily rate (₹)</label>
                <input id="dailyRate" className="input" type="number" min={100} max={10000} required value={form.dailyRate} onChange={set('dailyRate')} />
              </div>
            </div>
          </>
        )}

        {mode === 'signup' && (form.role === 'CONTRACTOR' || form.role === 'BUILDER') && (
          <div>
            <label className="label" htmlFor="companyName">Company name</label>
            <input id="companyName" className="input" required minLength={2} value={form.companyName} onChange={set('companyName')} />
          </div>
        )}

        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>

        {mode === 'signup' && (
          <div>
            <label className="label" htmlFor="phone">Mobile number</label>
            <input id="phone" className="input" type="tel" required placeholder="98765 43210" value={form.phone} onChange={set('phone')} />
          </div>
        )}

        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            className="input"
            type="password"
            required
            minLength={mode === 'signup' ? 8 : 1}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={set('password')}
          />
          {mode === 'signup' && <p className="field-hint">At least 8 characters.</p>}
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '0.25rem' }}>
          {loading ? 'Please wait…' : submitLabel}
        </button>
      </form>

      <p className="muted" style={{ textAlign: 'center', marginTop: '1.25rem' }}>
        Worker or contractor? <a href={`${PORTAL_URL}/login`}>Log in to the portal</a>
      </p>
    </div>
  );
}
