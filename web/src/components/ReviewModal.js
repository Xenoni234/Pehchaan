'use client';
import { useState } from 'react';
import Modal from './Modal';
import StarRating from './StarRating';
import { api } from '@/lib/api-client';

/** Rate a worker (bookingId) or a contractor (contractId). */
export default function ReviewModal({ title, bookingId, contractId, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError('Please choose a star rating');
      return;
    }
    setSaving(true);
    const res = await api('/api/reviews', {
      method: 'POST',
      body: { bookingId, contractId, rating, comment: comment || undefined },
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSubmitted();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        {error && <div className="alert alert-error">{error}</div>}
        <StarRating value={rating} onChange={setRating} />
        <div>
          <label className="label" htmlFor="review-comment">Comment (optional)</label>
          <textarea id="review-comment" className="input" rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Submitting…' : 'Submit rating'}
        </button>
      </form>
    </Modal>
  );
}
