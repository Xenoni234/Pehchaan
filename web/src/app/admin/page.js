'use client';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';
import VoiceMetrics from './VoiceMetrics';

const TABS = ['PENDING', 'VERIFIED', 'REJECTED'];

function SkillQueue({ onNotice }) {
  const { data, error, loading, reload } = usePolling('/api/admin/skills', 15000);
  const [busy, setBusy] = useState(null);

  const review = async (skill, action) => {
    setBusy(skill.id);
    const res = await api(`/api/admin/skills/${skill.id}`, { method: 'PATCH', body: { action } });
    setBusy(null);
    if (!res.ok) onNotice({ type: 'error', text: res.error });
    else onNotice({ type: 'success', text: `${skill.skillName} ${action === 'APPROVE' ? 'verified' : 'rejected'} for ${skill.workerName}.` });
    reload();
  };

  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data?.length) return <p className="muted">No skills waiting for verification.</p>;

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead>
          <tr><th>Worker</th><th>Skill</th><th>Level</th><th>Requested</th><th>Action</th></tr>
        </thead>
        <tbody>
          {data.map((s) => (
            <tr key={s.id}>
              <td>{s.workerName} <span className="muted">{s.pehchaanId ? `· ${s.pehchaanId}` : ''}</span></td>
              <td>{s.skillName}</td>
              <td>{s.proficiencyLevel?.toLowerCase()}</td>
              <td>{s.requestedAt ? new Date(s.requestedAt).toLocaleDateString('en-IN') : '—'}</td>
              <td>
                <span className="row" style={{ gap: '0.5rem', flexWrap: 'nowrap' }}>
                  <button className="btn btn-success btn-sm" disabled={busy === s.id} onClick={() => review(s, 'APPROVE')}>Verify</button>
                  <button className="btn btn-danger btn-sm" disabled={busy === s.id} onClick={() => review(s, 'REJECT')}>Reject</button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const [section, setSection] = useState('workers'); // workers | skills | voice
  const [status, setStatus] = useState('PENDING');
  const { data, error, loading, reload } = usePolling(`/api/admin/workers?status=${status}`, 15000);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);

  const decide = async (worker, action, rejectReason) => {
    setBusy(worker.id);
    const res = await api(`/api/admin/workers/${worker.id}`, { method: 'PATCH', body: { action, reason: rejectReason } });
    setBusy(null);
    if (!res.ok) setNotice({ type: 'error', text: res.error });
    else if (action === 'APPROVE') setNotice({ type: 'success', text: `${worker.name} verified. Pehchaan ID ${res.data.pehchaanId} issued.` });
    else setNotice({ type: 'success', text: `${worker.name} rejected.` });
    setRejecting(null);
    setReason('');
    reload();
  };

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Verification</h1>
          <p>Review background checks, issue Pehchaan IDs, verify skills and track the voice pilot.</p>
        </div>
        <div className="view-toggle" role="tablist">
          <button className={section === 'workers' ? 'active' : ''} onClick={() => setSection('workers')}>Workers</button>
          <button className={section === 'skills' ? 'active' : ''} onClick={() => setSection('skills')}>Skills</button>
          <button className={section === 'voice' ? 'active' : ''} onClick={() => setSection('voice')}>Voice</button>
        </div>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {section === 'workers' && error && <div className="alert alert-error">{error}</div>}

      {section === 'voice' && (
        <section className="glass card">
          <h2 className="section-title">Voice pilot targets</h2>
          <VoiceMetrics />
        </section>
      )}

      {section === 'skills' && (
        <section className="glass card">
          <h2 className="section-title">Skills waiting for verification</h2>
          <SkillQueue onNotice={setNotice} />
        </section>
      )}

      <section className="glass card" style={{ display: section === 'workers' ? undefined : 'none' }}>
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${status === t ? 'active' : ''}`} onClick={() => setStatus(t)}>
              {t} {data?.counts && `(${data.counts[t]})`}
            </button>
          ))}
        </div>

        {loading && !data && <p className="muted">Loading…</p>}
        {data?.workers.length === 0 && <p className="muted">No {status.toLowerCase()} workers.</p>}

        {data?.workers.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Category</th><th>Rate</th><th>Aadhaar</th><th>Registered</th><th>{status === 'PENDING' ? 'Action' : status === 'VERIFIED' ? 'Pehchaan ID' : 'Reason'}</th></tr>
              </thead>
              <tbody>
                {data.workers.map((w) => (
                  <tr key={w.id}>
                    <td>{w.name}</td>
                    <td>{w.phone}</td>
                    <td>{w.category}</td>
                    <td>{formatRupees(w.dailyRate)}</td>
                    <td>{w.aadhaar}</td>
                    <td>{new Date(w.registeredAt).toLocaleDateString('en-IN')}</td>
                    <td>
                      {status === 'VERIFIED' && <span className="badge badge-green">{w.pehchaanId}</span>}
                      {status === 'REJECTED' && (
                        <span className="row" style={{ gap: '0.5rem' }}>
                          <span className="muted">{w.rejectionReason}</span>
                          <button className="btn btn-outline btn-sm" disabled={busy === w.id} onClick={() => decide(w, 'APPROVE')}>Approve</button>
                        </span>
                      )}
                      {status === 'PENDING' && (
                        <span className="row" style={{ gap: '0.5rem', flexWrap: 'nowrap' }}>
                          <button className="btn btn-success btn-sm" disabled={busy === w.id} onClick={() => decide(w, 'APPROVE')}>Approve</button>
                          <button className="btn btn-danger btn-sm" disabled={busy === w.id} onClick={() => setRejecting(w)}>Reject</button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rejecting && (
        <Modal title={`Reject ${rejecting.name}`} onClose={() => setRejecting(null)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              decide(rejecting, 'REJECT', reason);
            }}
          >
            <div>
              <label className="label" htmlFor="reason">Reason</label>
              <textarea id="reason" className="input" rows={3} required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <button className="btn btn-danger" disabled={busy === rejecting.id}>Reject worker</button>
          </form>
        </Modal>
      )}
    </main>
  );
}
