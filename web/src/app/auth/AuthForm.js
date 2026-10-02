'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { CATEGORIES, ROLE_LABELS, SIGNUP_ROLES } from '@/lib/constants';

const ROLE_HINTS = {
  CUSTOMER: 'Hire verified workers for day jobs',
  WORKER: 'Laborer, electrician, plumber, carpenter…',
  CONTRACTOR: 'Manage sites, workers and payments',
  BUILDER: 'Hire contractors for your projects',
};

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
  const [handoff, setHandoff] = useState(null); // { portalUrl, redirectTo } for workers/contractors
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const switchMode = (m) => {
    setMode(m);
    setError('');
    setInfo('');
  };

  const finish = (data) => {
    if (data.portalUrl && !next) {
      setHandoff(data);
      setLoading(false);
      return;
    }
    router.replace(next || data.redirectTo || '/');
    router.refresh(); // re-render the server header with the new session
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');

    let res;
    if (mode === 'signup') {
      res = await api('/api/auth/signup', {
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
      });
    } else {
      res = await api('/api/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
    }

    if (!res.ok) {
      setLoading(false);
      setError(res.error);
      return;
    }
    finish(res.data);
  };

  const submitLabel =
    mode === 'signup'
      ? form.role === 'WORKER' ? 'Sign up & apply for Pehchaan ID' : 'Create account'
      : 'Login';

  if (handoff) {
    return (
      <div className="glass animate-fade-in-up stack" style={{ padding: '2.5rem', width: '100%', maxWidth: '520px', textAlign: 'center' }}>
        <h1 className="text-gradient" style={{ fontSize: '2.2rem' }}>Welcome!</h1>
        <p>Where would you like to go?</p>
        <a href={handoff.portalUrl} className="btn btn-primary" style={{ padding: '1rem' }}>
          🪪 Open Pehchaan Portal
        </a>
        <p className="muted" style={{ marginTop: '-0.5rem' }}>
          {handoff.redirectTo === '/contractor'
            ? 'Worksites, jobs, workforce, attendance and wages'
            : 'Your identity card, employment, attendance, wages, skills, documents and schemes'}
        </p>
        <button
          className="btn btn-outline"
          onClick={() => {
            router.replace(handoff.redirectTo);
            router.refresh();
          }}
        >
          {handoff.redirectTo === '/contractor' ? '📋 Builder hire requests' : '⚡ Gigs & site check-in'}
        </button>
      </div>
    );
  }

  return (
    <div className="glass animate-fade-in-up" style={{ padding: '2.5rem', width: '100%', maxWidth: '520px' }}>
      <h1 className="text-gradient" style={{ textAlign: 'center', fontSize: '2.5rem' }}>Pehchaan</h1>
      <p style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        {mode === 'login' ? 'Login to your account' : 'Create a new account'}
      </p>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')}>Login</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} className={`tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => switchMode('signup')}>Sign up</button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {info && <div className="alert alert-success">{info}</div>}

      <form onSubmit={submit} className="stack" style={{ gap: '1.1rem' }}>
        {mode === 'signup' && (
          <>
            <div>
              <label className="label" htmlFor="role">I am a</label>
              <select id="role" className="input" value={form.role} onChange={set('role')}>
                {SIGNUP_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]} — {ROLE_HINTS[r]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="name">Full name</label>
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

        <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem', padding: '1rem' }}>
          {loading ? 'Please wait…' : submitLabel}
        </button>
      </form>
    </div>
  );
}
