'use client';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import dynamic from 'next/dynamic';
import LocationPicker from '@/components/LocationPicker';
import ConfirmModal from '@/components/ConfirmModal';

const DynamicMap = dynamic(() => import('@/components/Map'), { ssr: false });
import { usePolling } from '@/hooks/usePolling';
import { formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';
import ProfileModal from '@/components/ProfileModal';
import ReviewModal from '@/components/ReviewModal';
import ReviewsModal from '@/components/ReviewsModal';
import { RatingText } from '@/components/StarRating';

const CONTRACT_BADGE = { PENDING: 'badge-amber', ACCEPTED: 'badge-green', REJECTED: 'badge-red', COMPLETED: 'badge-blue' };

function NewSiteModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', city: '', state: 'Maharashtra', dailyWage: 650 });
  const [location, setLocation] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!location) {
      setError('Drop a pin on the map where the site is — workers check in against this point.');
      return;
    }
    setSaving(true);
    const res = await api('/api/builder/sites', {
      method: 'POST',
      body: { ...form, latitude: location.latitude, longitude: location.longitude, dailyWage: Number(form.dailyWage) },
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onCreated();
  };

  return (
    <Modal title="New site" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        {error && <div className="alert alert-error">{error}</div>}
        <div>
          <label className="label" htmlFor="s-name">Project name</label>
          <input id="s-name" className="input" required minLength={2} placeholder="e.g. Andheri Heights Phase 2" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <span className="label">Site location</span>
          <LocationPicker
            value={location}
            onChange={(loc) => {
              setLocation(loc);
              if (loc.shortLabel && !form.city) setForm((f) => ({ ...f, city: loc.shortLabel }));
            }}
            height={220}
          />
          <p className="field-hint">Workers must be within 300 m of this pin to mark attendance.</p>
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label className="label" htmlFor="s-city">Area / city</label>
            <input id="s-city" className="input" required minLength={2} placeholder="e.g. Andheri, Mumbai" value={form.city} onChange={set('city')} />
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label className="label" htmlFor="s-state">State</label>
            <input id="s-state" className="input" required minLength={2} value={form.state} onChange={set('state')} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-wage">Daily wage per worker (₹)</label>
          <input id="s-wage" className="input" type="number" min={100} max={10000} required value={form.dailyWage} onChange={set('dailyWage')} />
        </div>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create site'}</button>
      </form>
    </Modal>
  );
}

function HireModal({ contractor, sites, onClose, onSent }) {
  const openSites = sites.filter((s) => s.status === 'ACTIVE' && !s.contractorName);
  const [siteId, setSiteId] = useState(openSites[0]?.id || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await api('/api/builder/contracts', { method: 'POST', body: { contractorId: contractor.id, siteId, message: message || undefined } });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSent();
  };

  return (
    <Modal title={`Hire ${contractor.companyName}`} onClose={onClose}>
      {openSites.length === 0 ? (
        <p className="muted">All your active sites already have a contractor. Create a new site first.</p>
      ) : (
        <form onSubmit={submit} className="stack">
          {error && <div className="alert alert-error">{error}</div>}
          <div>
            <label className="label" htmlFor="h-site">Site</label>
            <select id="h-site" className="input" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              {openSites.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.location}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="h-msg">Message (optional)</label>
            <textarea id="h-msg" className="input" rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Sending…' : 'Send hire request'}</button>
        </form>
      )}
    </Modal>
  );
}

export default function BuilderDashboard() {
  const dash = usePolling('/api/builder', 15000);
  const profile = usePolling('/api/profile', 0);
  const [showProfile, setShowProfile] = useState(false);
  const [showNewSite, setShowNewSite] = useState(false);
  const [hireContractor, setHireContractor] = useState(null);
  const [rateContract, setRateContract] = useState(null);
  const [reviewsFor, setReviewsFor] = useState(null);
  const [notice, setNotice] = useState(null);
  const [completing, setCompleting] = useState(null);

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const updateSite = async (site, body, successText) => {
    const res = await api(`/api/builder/sites/${site.id}`, { method: 'PATCH', body });
    if (!res.ok) flash('error', res.error);
    else if (successText) flash('success', successText);
    dash.reload();
  };

  const data = dash.data;

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <span className="eyebrow">Builder workspace</span>
          <h1>Your projects</h1>
          <p>{data?.companyName || 'Hire contractors and track your projects.'}</p>
        </div>
        <div className="row">
          <button className="btn btn-primary" onClick={() => setShowNewSite(true)}>+ New site</button>
          <button onClick={() => setShowProfile(true)} className="btn btn-outline" disabled={!profile.data}>My profile</button>
        </div>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {dash.error && <div className="alert alert-error">{dash.error}</div>}
      {dash.loading && !data && <p>Loading…</p>}

      {data && (
        <>
          <div className="grid grid-cols-2">
            <section className="glass card">
              <h2 className="section-title">Sites</h2>
              {data.sites.some((s) => s.latitude != null) && (
                <div style={{ marginBottom: '1rem' }}>
                  <DynamicMap
                    height="220px"
                    markers={data.sites.map((s) => ({
                      key: s.id,
                      position: [s.latitude, s.longitude],
                      label: `${s.name} · ${s.progressPercent}%`,
                      kind: s.status === 'ACTIVE' ? 'primary' : 'success',
                    }))}
                  />
                </div>
              )}
              {data.sites.length === 0 && <p className="muted">No sites yet. Create one to start hiring.</p>}
              <div className="stack">
                {data.sites.map((s) => (
                  <div key={s.id} className="glass card-sm">
                    <div className="row-between">
                      <h3 style={{ fontSize: '1.2rem' }}>{s.name}</h3>
                      <span className={`badge ${s.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{s.status}</span>
                    </div>
                    <p className="muted">
                      {s.location} · {s.contractorName ? `Contractor: ${s.contractorName}` : 'No contractor yet'} · {s.workersCount} worker(s) · {formatRupees(s.dailyWage)}/day
                    </p>
                    <div className="progress" style={{ marginTop: '0.75rem' }}><div style={{ width: `${s.progressPercent}%` }} /></div>
                    <div className="row-between" style={{ marginTop: '0.5rem' }}>
                      <span className="muted">{s.progressPercent}% complete</span>
                      {s.status === 'ACTIVE' && (
                        <span className="row" style={{ gap: '0.5rem' }}>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            defaultValue={s.progressPercent}
                            aria-label={`Progress for ${s.name}`}
                            onMouseUp={(e) => updateSite(s, { progressPercent: Number(e.currentTarget.value) })}
                            onTouchEnd={(e) => updateSite(s, { progressPercent: Number(e.currentTarget.value) })}
                            onKeyUp={(e) => updateSite(s, { progressPercent: Number(e.currentTarget.value) })}
                          />
                          <button className="btn btn-outline btn-sm" onClick={() => setCompleting(s)}>
                            Complete
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass card">
              <h2 className="section-title">Contractors</h2>
              <div className="stack">
                {data.contractors.map((c) => (
                  <div key={c.id} className="glass card-sm row-between">
                    <div>
                      <h4 style={{ fontSize: '1.1rem' }}>{c.companyName}</h4>
                      <p className="muted">
                        <button className="link-btn" style={{ color: 'inherit', fontSize: 'inherit' }} onClick={() => setReviewsFor(c)}>
                          <RatingText avg={c.ratingAvg} count={c.ratingCount} />
                        </button>{' '}
                        | {c.activeSites} active site(s) | {c.workersCount} worker(s)
                      </p>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => setHireContractor(c)}>Hire</button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="glass card" style={{ marginTop: '2rem' }}>
            <h2 className="section-title">Contracts</h2>
            {data.contracts.length === 0 ? (
              <p className="muted">No hire requests sent yet.</p>
            ) : (
              <table className="table">
                <thead><tr><th>Site</th><th>Contractor</th><th>Status</th><th>Sent</th><th /></tr></thead>
                <tbody>
                  {data.contracts.map((c) => (
                    <tr key={c.id}>
                      <td>{c.siteName}</td>
                      <td>{c.contractorName}</td>
                      <td><span className={`badge ${CONTRACT_BADGE[c.status]}`}>{c.status}</span></td>
                      <td>{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                      <td>
                        {c.review ? (
                          <span className="muted">{'★'.repeat(c.review.rating)}</span>
                        ) : ['ACCEPTED', 'COMPLETED'].includes(c.status) ? (
                          <button className="btn btn-outline btn-sm" onClick={() => setRateContract(c)}>★ Rate</button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}

      {completing && (
        <ConfirmModal
          title={`Complete ${completing.name}?`}
          message="This marks the site 100% done, completes the contractor's contract and ends the workers' assignments."
          confirmLabel="Mark completed"
          onConfirm={() => {
            updateSite(completing, { status: 'COMPLETED' }, 'Site marked completed.');
            setCompleting(null);
          }}
          onClose={() => setCompleting(null)}
        />
      )}
      {showNewSite && (
        <NewSiteModal onClose={() => setShowNewSite(false)} onCreated={() => { setShowNewSite(false); dash.reload(); flash('success', 'Site created.'); }} />
      )}
      {hireContractor && data && (
        <HireModal
          contractor={hireContractor}
          sites={data.sites}
          onClose={() => setHireContractor(null)}
          onSent={() => { setHireContractor(null); dash.reload(); flash('success', 'Hire request sent.'); }}
        />
      )}
      {rateContract && (
        <ReviewModal
          title={`Rate ${rateContract.contractorName}`}
          contractId={rateContract.id}
          onClose={() => setRateContract(null)}
          onSubmitted={() => { setRateContract(null); dash.reload(); flash('success', 'Thanks for your rating!'); }}
        />
      )}
      {reviewsFor && <ReviewsModal userId={reviewsFor.userId} name={reviewsFor.companyName} onClose={() => setReviewsFor(null)} />}
      {showProfile && profile.data && (
        <ProfileModal
          profile={profile.data}
          onClose={() => setShowProfile(false)}
          onSaved={() => { setShowProfile(false); profile.reload(); dash.reload(); flash('success', 'Profile saved.'); }}
        />
      )}
    </main>
  );
}
