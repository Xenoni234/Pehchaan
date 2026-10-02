'use client';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { formatRupees } from '@/lib/constants';
import ProfileModal from '@/components/ProfileModal';
import { RatingText } from '@/components/StarRating';

function AssignWorkerForm({ siteId, onDone }) {
  const [pehchaanId, setPehchaanId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const res = await api(`/api/contractor/sites/${siteId}/assign`, { method: 'POST', body: { pehchaanId } });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPehchaanId('');
    onDone(`${res.data.assigned} assigned to the site.`);
  };

  return (
    <form onSubmit={submit} style={{ marginTop: '0.75rem' }}>
      <div className="row" style={{ gap: '0.5rem' }}>
        <input className="input" style={{ flex: 1, minWidth: 140 }} placeholder="Worker Pehchaan ID (e.g. PCH-1001)" required value={pehchaanId} onChange={(e) => setPehchaanId(e.target.value)} />
        <button className="btn btn-primary btn-sm" disabled={saving}>{saving ? '…' : '+ Assign'}</button>
      </div>
      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', marginTop: '0.3rem' }}>{error}</p>}
    </form>
  );
}

export default function ContractorDashboard() {
  const dash = usePolling('/api/contractor', 15000);
  const profile = usePolling('/api/profile', 0);
  const [showProfile, setShowProfile] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(null);

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const act = async (key, path, method, body, successText) => {
    setBusy(key);
    const res = await api(path, { method, body });
    setBusy(null);
    if (!res.ok) flash('error', res.error);
    else if (successText) flash('success', successText);
    dash.reload();
  };

  const data = dash.data;
  const pendingContracts = data?.contracts.filter((c) => c.status === 'PENDING') || [];
  const requestedPayouts = data?.payouts.filter((p) => p.status === 'REQUESTED') || [];
  const paidPayouts = data?.payouts.filter((p) => p.status === 'PAID') || [];

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <h1 className="text-gradient">Contractor Dashboard</h1>
          <p>
            {data ? <>{data.contractor.companyName} · <RatingText avg={data.contractor.ratingAvg} count={data.contractor.ratingCount} /></> : 'Manage your site workers, attendance, and payments.'}
          </p>
        </div>
        <button onClick={() => setShowProfile(true)} className="btn btn-outline" disabled={!profile.data}>👤 My Profile</button>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {dash.error && <div className="alert alert-error">{dash.error}</div>}
      {dash.loading && !data && <p>Loading…</p>}

      {pendingContracts.length > 0 && (
        <section className="glass card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--accent)' }}>
          <h2 className="section-title">New Hire Requests 🔔</h2>
          <div className="stack">
            {pendingContracts.map((c) => (
              <div key={c.id} className="glass card-sm row-between">
                <div>
                  <strong>{c.builderName}</strong> wants to hire you for <strong>{c.siteName}</strong>
                  <p className="muted">{c.siteLocation}{c.message ? ` · “${c.message}”` : ''}</p>
                </div>
                <div className="row">
                  <button className="btn btn-primary btn-sm" disabled={busy === c.id} onClick={() => act(c.id, `/api/contractor/contracts/${c.id}`, 'PATCH', { action: 'ACCEPT' }, 'Contract accepted. The site is now in your list.')}>Accept</button>
                  <button className="btn btn-outline btn-sm" disabled={busy === c.id} onClick={() => act(c.id, `/api/contractor/contracts/${c.id}`, 'PATCH', { action: 'REJECT' }, 'Request declined.')}>Decline</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {data && (
        <div className="grid grid-cols-2">
          <section className="glass card">
            <h2 className="section-title">Your Sites</h2>
            {data.sites.length === 0 && <p className="muted">No sites yet. Builders can send you hire requests.</p>}
            <div className="stack" style={{ gap: '1.5rem' }}>
              {data.sites.map((site) => (
                <div key={site.id} className="glass card-sm">
                  <div className="row-between">
                    <h3 style={{ fontSize: '1.25rem' }}>{site.name}</h3>
                    <span className={`badge ${site.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{site.status}</span>
                  </div>
                  <p className="muted">{site.location} · Builder: {site.builderName} · {formatRupees(site.dailyWage)}/day</p>
                  <div className="progress" style={{ margin: '0.6rem 0' }}><div style={{ width: `${site.progressPercent}%` }} /></div>

                  <h4 style={{ margin: '0.75rem 0 0.5rem' }}>
                    Present today: {site.attendance.present}/{site.attendance.total}
                  </h4>
                  <ul className="stack" style={{ listStyle: 'none', gap: '0.4rem' }}>
                    {site.workers.length === 0 && <li className="muted">No workers assigned yet.</li>}
                    {site.workers.map((w) => (
                      <li key={w.workerProfileId} className="row-between" style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--card-border)' }}>
                        <span>
                          {w.name} <span className="muted">({w.pehchaanId} · {w.category})</span>
                        </span>
                        <span className="row" style={{ gap: '0.5rem' }}>
                          <span className={`badge ${w.presentToday ? 'badge-green' : 'badge-red'}`}>{w.presentToday ? 'PRESENT' : 'ABSENT'}</span>
                          {site.status === 'ACTIVE' && (
                            <button
                              className="link-btn"
                              style={{ color: '#f87171' }}
                              disabled={busy === w.workerProfileId}
                              onClick={() => confirm(`Remove ${w.name} from ${site.name}?`) && act(w.workerProfileId, `/api/contractor/sites/${site.id}/assign`, 'DELETE', { workerProfileId: w.workerProfileId }, `${w.name} removed.`)}
                            >
                              Remove
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {site.status === 'ACTIVE' && (
                    <AssignWorkerForm siteId={site.id} onDone={(msg) => { flash('success', msg); dash.reload(); }} />
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="glass card">
            <h2 className="section-title">Wage Payouts</h2>
            <h4 style={{ marginBottom: '0.5rem' }}>Requested by workers</h4>
            {requestedPayouts.length === 0 && <p className="muted">No pending payout requests.</p>}
            <div className="stack">
              {requestedPayouts.map((p) => (
                <div key={p.id} className="glass card-sm row-between">
                  <div>
                    <strong>{p.workerName}</strong> <span className="muted">({p.pehchaanId})</span>
                    <p className="muted">{p.siteName} · {p.days} day(s)</p>
                  </div>
                  <div className="row">
                    <strong>{formatRupees(p.amount)}</strong>
                    <button className="btn btn-success btn-sm" disabled={busy === p.id} onClick={() => act(p.id, `/api/contractor/payouts/${p.id}`, 'PATCH', undefined, `Marked ${formatRupees(p.amount)} as paid to ${p.workerName}.`)}>Mark paid</button>
                  </div>
                </div>
              ))}
            </div>

            <h4 style={{ margin: '1.5rem 0 0.5rem' }}>Paid</h4>
            {paidPayouts.length === 0 ? (
              <p className="muted">No payments yet.</p>
            ) : (
              <table className="table">
                <thead><tr><th>Worker</th><th>Site</th><th>Amount</th><th>Paid on</th></tr></thead>
                <tbody>
                  {paidPayouts.map((p) => (
                    <tr key={p.id}>
                      <td>{p.workerName}</td>
                      <td>{p.siteName}</td>
                      <td>{formatRupees(p.amount)}</td>
                      <td>{new Date(p.paidAt).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}

      {showProfile && profile.data && (
        <ProfileModal
          profile={profile.data}
          onClose={() => setShowProfile(false)}
          onSaved={() => {
            setShowProfile(false);
            profile.reload();
            dash.reload();
            flash('success', 'Profile saved.');
          }}
        />
      )}
    </main>
  );
}
