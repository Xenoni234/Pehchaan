'use client';
import Modal from './Modal';
import { usePolling } from '@/hooks/usePolling';

export default function ReviewsModal({ userId, name, onClose }) {
  const { data, loading, error } = usePolling(`/api/reviews?userId=${encodeURIComponent(userId)}`, 0);

  return (
    <Modal title={`Reviews · ${name}`} onClose={onClose}>
      {loading && <p className="muted">Loading…</p>}
      {error && <div className="alert alert-error">{error}</div>}
      {data && data.length === 0 && <p className="muted">No reviews yet.</p>}
      <div className="stack">
        {data?.map((r) => (
          <div key={r.id} className="glass card-sm">
            <div className="row-between">
              <strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong>
              <span className="muted">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            {r.comment && <p style={{ fontSize: '0.95rem', marginTop: '0.3rem' }}>{r.comment}</p>}
            <p className="muted">— {r.reviewerName}</p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
