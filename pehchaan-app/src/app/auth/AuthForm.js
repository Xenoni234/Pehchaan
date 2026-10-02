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
  const [loginMethod, setLoginMethod] = useState('password'); // password | otp
  const [form, setForm] = useState({
    role: initialRole,
    name: '',
    phone: '',
    password: '',
    aadhaar: '',
    category: CATEGORIES[0],
    dailyRate: '',
    companyName: '',
    code: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState('');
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
          phone: form.phone,
          password: form.password,
          ...(form.role === 'WORKER' && { aadhaar: form.aadhaar, category: form.category, dailyRate: Number(form.dailyRate) }),
          ...((form.role === 'CONTRACTOR' || form.role === 'BUILDER') && { companyName: form.companyName }),
        },
      });
    } else if (loginMethod === 'password') {
      res = await api('/api/auth/login', { method: 'POST', body: { phone: form.phone, password: form.password } });
    } else if (!otpSent) {
      res = await api('/api/auth/otp/request', { method: 'POST', body: { phone: form.phone } });
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOtpSent(true);
      setDevCode(res.data.devCode || '');
      setInfo('A 6-digit code has been sent to your phone.');
      return;
    } else {
      res = await api('/api/auth/otp/verify', { method: 'POST', body: { phone: form.phone, code: form.code } });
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
      : loginMethod === 'otp' && !otpSent ? 'Send OTP' : 'Login';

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
      {devCode && otpSent && mode === 'login' && loginMethod === 'otp' && (
        <div className="alert alert-info">Dev mode: your OTP is <strong>{devCode}</strong></div>
      )}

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

        {mode === 'login' && (
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button type="button" className={`tab ${loginMethod === 'password' ? 'active' : ''}`} onClick={() => { setLoginMethod('password'); setError(''); setInfo(''); }}>Password</button>
            <button type="button" className={`tab ${loginMethod === 'otp' ? 'active' : ''}`} onClick={() => { setLoginMethod('otp'); setError(''); setInfo(''); }}>OTP</button>
          </div>
        )}

        <div>
          <label className="label" htmlFor="phone">Phone number</label>
          <input
            id="phone"
            className="input"
            type="tel"
            required
            placeholder="98765 43210"
            value={form.phone}
            disabled={mode === 'login' && loginMethod === 'otp' && otpSent}
            onChange={set('phone')}
          />
        </div>

        {(mode === 'signup' || loginMethod === 'password') && (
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
        )}

        {mode === 'login' && loginMethod === 'otp' && otpSent && (
          <div>
            <label className="label" htmlFor="code">6-digit code</label>
            <input id="code" className="input" inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={form.code} onChange={set('code')} />
            <button type="button" className="link-btn" style={{ marginTop: '0.4rem' }} onClick={() => { setOtpSent(false); setDevCode(''); setInfo(''); }}>
              Change number / resend
            </button>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem', padding: '1rem' }}>
          {loading ? 'Please wait…' : submitLabel}
        </button>
      </form>
    </div>
  );
}
