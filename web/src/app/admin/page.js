'use client';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';

const TABS = ['PENDING', 'VERIFIED', 'REJECTED'];

export default function AdminDashboard() {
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
          <h1 className="text-gradient">Worker Verification</h1>
          <p>Review background checks and issue Pehchaan IDs.</p>
        </div>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="glass card">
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
