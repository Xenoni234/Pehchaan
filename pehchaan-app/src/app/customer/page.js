'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { CATEGORIES, formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';
import ProfileModal from '@/components/ProfileModal';
import ReviewModal from '@/components/ReviewModal';
import ReviewsModal from '@/components/ReviewsModal';
import { RatingText } from '@/components/StarRating';
import BookingTimeline, { StatusBadge } from '@/components/BookingTimeline';

const DynamicMap = dynamic(() => import('@/components/Map'), { ssr: false });

export default function CustomerDashboard() {
  const [category, setCategory] = useState('All');
  const [tab, setTab] = useState('active');
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [rateBooking, setRateBooking] = useState(null);
  const [reviewsFor, setReviewsFor] = useState(null);
  const [mapBooking, setMapBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const profile = usePolling('/api/profile', 0);
  const workers = usePolling(`/api/workers?category=${encodeURIComponent(category)}`, 15000);
  const bookings = usePolling(`/api/bookings?scope=${tab}`, 8000);

  const me = profile.data;
  const needsAddress = me && !me.address;

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const confirmBooking = async () => {
    setBusy(true);
    const res = await api('/api/bookings', { method: 'POST', body: { workerUserId: selectedWorker.userId } });
    setBusy(false);
    setSelectedWorker(null);
    if (!res.ok) {
      flash('error', res.error);
      return;
    }
    flash('success', `Request sent to ${selectedWorker.name}. You'll see it update when they accept.`);
    setTab('active');
    bookings.reload();
  };

  const cancelBooking = async (booking) => {
    if (!confirm(`Cancel your booking with ${booking.worker.name}?`)) return;
    const res = await api(`/api/bookings/${booking.id}`, { method: 'PATCH', body: { action: 'CANCEL' } });
    if (!res.ok) flash('error', res.error);
    else flash('success', 'Booking cancelled.');
    bookings.reload();
  };

  const bookingMarkers = (b) => [
    { position: [b.worker.latitude, b.worker.longitude], label: `Worker: ${b.worker.name}` },
    { position: [b.customer.latitude, b.customer.longitude], label: 'You' },
  ];

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <h1 className="text-gradient">Hire Workers on Demand</h1>
          <p>Verified professionals and laborers near you{me ? `, ${me.name}` : ''}.</p>
        </div>
        <button onClick={() => setShowProfile(true)} className="btn btn-outline" disabled={!me}>
          👤 My Profile {needsAddress && <span style={{ color: '#ef4444', fontWeight: 'bold', marginLeft: 4 }}>!</span>}
        </button>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {needsAddress && (
        <div className="alert alert-warning">
          Add your address in <button className="link-btn" onClick={() => setShowProfile(true)}>My Profile</button> before booking. Saving your location also shows distances to workers.
        </div>
      )}

      <div className="grid grid-cols-2">
        <section className="glass card">
          <h2 className="section-title">Available Workers</h2>
          <div className="row" style={{ gap: '0.5rem', marginBottom: '1.25rem' }}>
            {['All', ...CATEGORIES].map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} className={`btn btn-sm ${category === cat ? 'btn-primary' : 'btn-outline'}`}>
                {cat}
              </button>
            ))}
          </div>

          {workers.error && <div className="alert alert-error">{workers.error}</div>}
          <div className="stack">
            {workers.loading && !workers.data && <p className="muted">Loading verified workers…</p>}
            {workers.data?.length === 0 && <p className="muted">No workers online in this category right now.</p>}
            {workers.data?.map((w) => (
              <div key={w.userId} className="glass card-sm row-between">
                <div>
                  <h4 style={{ fontSize: '1.15rem' }}>
                    {w.name} <span className="badge badge-green">✔ Verified</span>
                  </h4>
                  <p style={{ fontSize: '0.9rem', color: 'var(--accent)' }}>
                    <button className="link-btn" style={{ color: 'inherit', fontSize: 'inherit' }} onClick={() => setReviewsFor(w)}>
                      <RatingText avg={w.ratingAvg} count={w.ratingCount} />
                    </button>{' '}
                    | {w.category} | {w.distanceKm !== null ? `${w.distanceKm} km` : 'distance unknown'}
                  </p>
                  <p className="muted">ID {w.pehchaanId} · {formatRupees(w.dailyRate)}/day</p>
                </div>
                <button onClick={() => (needsAddress ? setShowProfile(true) : setSelectedWorker(w))} className="btn btn-primary btn-sm">
                  Book Now
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="glass card">
          <h2 className="section-title">Your Bookings</h2>
          <div className="tabs">
            <button className={`tab ${tab === 'active' ? 'active' : ''}`} onClick={() => setTab('active')}>Active</button>
            <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>History</button>
          </div>

          {bookings.error && <div className="alert alert-error">{bookings.error}</div>}
          {bookings.data?.length === 0 && (
            <p className="muted">{tab === 'active' ? 'You have no active bookings right now.' : 'No past bookings yet.'}</p>
          )}

          <div className="stack">
            {bookings.data?.map((b) => (
              <div key={b.id} className="glass card-sm" style={{ borderLeft: '4px solid var(--primary)' }}>
                <div className="row-between">
                  <h4 style={{ fontSize: '1.1rem' }}>{b.worker.name} <span className="muted">({b.worker.pehchaanId})</span></h4>
                  <StatusBadge status={b.status} />
                </div>
                <p className="muted">{b.category} · {formatRupees(b.rate)} · {new Date(b.createdAt).toLocaleString('en-IN')}</p>
                {tab === 'active' && <BookingTimeline status={b.status} />}

                {tab === 'active' && b.status !== 'REQUESTED' && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <div className="row-between" style={{ marginBottom: '0.4rem' }}>
                      <span className="muted">Worker location</span>
                      <button className="link-btn" onClick={() => setMapBooking(b)}>🔍 Enlarge</button>
                    </div>
                    <DynamicMap markers={bookingMarkers(b)} height="160px" />
                  </div>
                )}

                <div className="row" style={{ marginTop: '0.75rem' }}>
                  {['ACCEPTED', 'IN_PROGRESS'].includes(b.status) && (
                    <a href={`tel:+91${b.worker.phone}`} className="btn btn-outline btn-sm">📞 Call worker</a>
                  )}
                  {['REQUESTED', 'ACCEPTED'].includes(b.status) && (
                    <button onClick={() => cancelBooking(b)} className="btn btn-danger btn-sm">Cancel</button>
                  )}
                  {b.status === 'COMPLETED' && !b.review && (
                    <button onClick={() => setRateBooking(b)} className="btn btn-primary btn-sm">⭐ Rate worker</button>
                  )}
                  {b.review && <span className="muted">You rated {'★'.repeat(b.review.rating)}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {selectedWorker && (
        <Modal title="Confirm booking" onClose={() => setSelectedWorker(null)}>
          <p style={{ marginBottom: '1rem' }}>
            Book <strong>{selectedWorker.name}</strong> for {selectedWorker.category} work at <strong>{me?.address}</strong>?
          </p>
          <p style={{ color: 'var(--accent)', marginBottom: '1.5rem' }}>Rate: {formatRupees(selectedWorker.dailyRate)}/day, paid directly to the worker after the job.</p>
          <div className="row">
            <button className="btn btn-primary" onClick={confirmBooking} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
            <button className="btn btn-outline" onClick={() => setSelectedWorker(null)} disabled={busy}>Back</button>
          </div>
        </Modal>
      )}

      {mapBooking && (
        <Modal title={`Tracking ${mapBooking.worker.name}`} onClose={() => setMapBooking(null)} large>
          <div style={{ flexGrow: 1 }}>
            <DynamicMap markers={bookingMarkers(mapBooking)} height="100%" />
          </div>
        </Modal>
      )}

      {showProfile && me && (
        <ProfileModal
          profile={me}
          requireAddress
          onClose={() => setShowProfile(false)}
          onSaved={() => {
            setShowProfile(false);
            profile.reload();
            workers.reload();
            flash('success', 'Profile saved.');
          }}
        />
      )}

      {rateBooking && (
        <ReviewModal
          title={`Rate ${rateBooking.worker.name}`}
          bookingId={rateBooking.id}
          onClose={() => setRateBooking(null)}
          onSubmitted={() => {
            setRateBooking(null);
            bookings.reload();
            workers.reload();
            flash('success', 'Thanks for your rating!');
          }}
        />
      )}

      {reviewsFor && <ReviewsModal userId={reviewsFor.userId} name={reviewsFor.name} onClose={() => setReviewsFor(null)} />}
    </main>
  );
}
