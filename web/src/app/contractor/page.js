'use client';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { formatRupees } from '@/lib/constants';
import ProfileModal from '@/components/ProfileModal';
import { RatingText } from '@/components/StarRating';

const CONTRACT_BADGE = { PENDING: 'badge-amber', ACCEPTED: 'badge-green', REJECTED: 'badge-red', COMPLETED: 'badge-blue' };

export default function ContractorDashboard() {
  const dash = usePolling('/api/contractor', 15000);
  const profile = usePolling('/api/profile', 0);
  const [showProfile, setShowProfile] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(null);

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const respond = async (contract, action) => {
    setBusy(contract.id);
    const res = await api(`/api/contractor/contracts/${contract.id}`, { method: 'PATCH', body: { action } });
    setBusy(null);
    if (!res.ok) flash('error', res.error);
    else if (action === 'ACCEPT') flash('success', `Contract accepted. ${contract.siteName} is now in your portal's Worksites — add your workforce there.`);
    else flash('success', 'Request declined.');
    dash.reload();
  };

  const data = dash.data;
  const pending = data?.contracts.filter((c) => c.status === 'PENDING') || [];
  const history = data?.contracts.filter((c) => c.status !== 'PENDING') || [];

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <h1 className="text-gradient">Contractor Dashboard</h1>
          <p>
            {data ? <>{data.contractor.companyName} · <RatingText avg={data.contractor.ratingAvg} count={data.contractor.ratingCount} /></> : 'Builder hire requests and your sites.'}
          </p>
        </div>
        <div className="row">
          <a href="/api/auth/portal" className="btn btn-primary">🏗️ Open Portal</a>
          <button onClick={() => setShowProfile(true)} className="btn btn-outline" disabled={!profile.data}>👤 My Profile</button>
        </div>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {dash.error && <div className="alert alert-error">{dash.error}</div>}
      {dash.loading && !data && <p>Loading…</p>}

      {data?.pendingWages > 0 && (
        <div className="alert alert-warning">
          💰 {data.pendingWages} wage request(s) from workers are waiting. <a href="/api/auth/portal" className="link-btn">Review them in the portal → Wages</a>
        </div>
      )}

      {data && (
        <>
          <section className="glass card" style={{ marginBottom: '2rem', borderLeft: pending.length ? '4px solid var(--accent)' : undefined }}>
            <h2 className="section-title">Hire Requests from Builders {pending.length > 0 && '🔔'}</h2>
            {pending.length === 0 && <p className="muted">No new requests. Builders can find you on Pehchaan and send hire requests.</p>}
            <div className="stack">
              {pending.map((c) => (
                <div key={c.id} className="glass card-sm row-between">
                  <div>
                    <strong>{c.builderName}</strong> wants to hire you for <strong>{c.siteName}</strong>
                    <p className="muted">{c.siteLocation}{c.message ? ` · “${c.message}”` : ''}</p>
                  </div>
                  <div className="row">
                    <button className="btn btn-primary btn-sm" disabled={busy === c.id} onClick={() => respond(c, 'ACCEPT')}>Accept</button>
                    <button className="btn btn-outline btn-sm" disabled={busy === c.id} onClick={() => respond(c, 'REJECT')}>Decline</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-2">
            <section className="glass card">
              <h2 className="section-title">Your Worksites</h2>
              {data.sites.length === 0 && <p className="muted">No worksites yet.</p>}
              <div className="stack">
                {data.sites.map((s) => (
                  <div key={s.id} className="glass card-sm">
                    <div className="row-between">
                      <h3 style={{ fontSize: '1.15rem' }}>{s.name}</h3>
                      <span className={`badge ${s.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{s.status}</span>
                    </div>
                    <p className="muted">
                      {s.location || 'Location not set'}{s.builderName ? ` · Builder: ${s.builderName}` : ''} · {s.workersCount} worker(s) · {formatRupees(s.dailyWage)}/day
                    </p>
                    {s.builderName && (
                      <div className="progress" style={{ marginTop: '0.5rem' }}><div style={{ width: `${s.progressPercent}%` }} /></div>
                    )}
                  </div>
                ))}
              </div>
              <p className="muted" style={{ marginTop: '1rem' }}>
                Manage jobs, workforce, attendance and wages for these sites in the <a href="/api/auth/portal" className="link-btn">Pehchaan Portal</a>.
              </p>
            </section>

            <section className="glass card">
              <h2 className="section-title">Contract History</h2>
              {history.length === 0 ? (
                <p className="muted">No past contracts.</p>
              ) : (
                <table className="table">
                  <thead><tr><th>Site</th><th>Builder</th><th>Status</th></tr></thead>
                  <tbody>
                    {history.map((c) => (
                      <tr key={c.id}>
                        <td>{c.siteName}</td>
                        <td>{c.builderName}</td>
                        <td><span className={`badge ${CONTRACT_BADGE[c.status]}`}>{c.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>
        </>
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
