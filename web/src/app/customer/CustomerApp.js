'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { api } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { SERVICES, SERVICE_ICON, formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';
import ConfirmModal from '@/components/ConfirmModal';
import ProfileModal from '@/components/ProfileModal';
import ReviewModal from '@/components/ReviewModal';
import ReviewsModal from '@/components/ReviewsModal';
import { RatingText } from '@/components/StarRating';
import BookingTimeline, { StatusBadge } from '@/components/BookingTimeline';

const DynamicMap = dynamic(() => import('@/components/Map'), { ssr: false });

const TRIP_HEADLINE = {
  REQUESTED: 'Waiting for the worker to accept…',
  ACCEPTED: 'Worker accepted — on the way',
  IN_PROGRESS: 'Work in progress',
};

const initials = (name = '') => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export default function CustomerApp({ initialCategory }) {
  const [category, setCategory] = useState(initialCategory);
  const [tab, setTab] = useState('active');
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [rateBooking, setRateBooking] = useState(null);
  const [reviewsFor, setReviewsFor] = useState(null);
  const [mapBooking, setMapBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [view, setView] = useState('list'); // list | map
  const [cancelling, setCancelling] = useState(null);
  const [payBooking, setPayBooking] = useState(null);

  const profile = usePolling('/api/profile', 0);
  const workers = usePolling(`/api/workers?category=${encodeURIComponent(category)}`, 15000);
  const bookings = usePolling(`/api/bookings?scope=${tab}`, 6000);

  const me = profile.data;
  const needsAddress = me && !me.address;

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const confirmBooking = async () => {
    setBusy(true);
    const res = await api('/api/bookings', { method: 'POST', body: { workerUserId: selectedWorker.userId } });
    setBusy(false);
    const name = selectedWorker.name;
    setSelectedWorker(null);
    if (!res.ok) {
      flash('error', res.error);
      return;
    }
    flash('success', `Request sent to ${name}. We'll update you as soon as they accept.`);
    setTab('active');
    bookings.reload();
  };

  const cancelBooking = async () => {
    const booking = cancelling;
    setBusy(true);
    const res = await api(`/api/bookings/${booking.id}`, { method: 'PATCH', body: { action: 'CANCEL' } });
    setBusy(false);
    setCancelling(null);
    if (!res.ok) flash('error', res.error);
    else flash('success', 'Booking cancelled.');
    bookings.reload();
  };

  const markPaid = async (paymentMethod) => {
    const booking = payBooking;
    setBusy(true);
    const res = await api(`/api/bookings/${booking.id}`, { method: 'PATCH', body: { action: 'PAY', paymentMethod } });
    setBusy(false);
    setPayBooking(null);
    if (!res.ok) {
      flash('error', res.error);
      return;
    }
    flash('success', `Payment recorded. ${booking.worker.name} has been notified.`);
    bookings.reload();
    if (!booking.review) setRateBooking(booking);
  };

  const bookingMarkers = (b) => [
    { position: [b.worker.latitude, b.worker.longitude], label: `${b.worker.name} (live)`, kind: 'primary', pinLabel: initials(b.worker.name) },
    { position: [b.customer.latitude, b.customer.longitude], label: 'You', kind: 'ink', pinLabel: '⌂' },
  ];

  const workerMarkers = [
    ...(me?.latitude != null ? [{ key: 'me', position: [me.latitude, me.longitude], label: 'You', kind: 'ink', pinLabel: '⌂' }] : []),
    ...(workers.data || []).map((w) => ({
      key: w.userId,
      position: [w.latitude, w.longitude],
      label: `${w.name} · ${w.category} · ${formatRupees(w.dailyRate)}/day`,
      kind: 'primary',
      pinLabel: initials(w.name),
      onClick: () => (needsAddress ? setShowProfile(true) : setSelectedWorker(w)),
    })),
  ];

  const activeCount = tab === 'active' ? bookings.data?.length || 0 : null;

  return (
    <main className="container animate-fade-in-up">
      {/* Where the job is — like a pickup location */}
      <div className="glass address-bar">
        <div className="row" style={{ gap: '0.85rem', flexWrap: 'nowrap', minWidth: 0 }}>
          <span className="service-icon" aria-hidden>📍</span>
          <div style={{ minWidth: 0 }}>
            <span className="muted">Service address</span>
            <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {me ? me.address || 'Add your address to start booking' : 'Loading…'}
            </strong>
          </div>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => setShowProfile(true)} disabled={!me}>
          {needsAddress ? 'Add address' : 'Change'}
        </button>
      </div>

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}
      {needsAddress && (
        <div className="alert alert-warning">
          Add your address before booking. Saving your location also shows how far each worker is.
        </div>
      )}

      <div className="book-layout">
        <section>
          <div className="row-between" style={{ marginBottom: '0.75rem' }}>
            <div>
              <h1 style={{ fontSize: '1.7rem', marginBottom: 0 }}>
                {category === 'All' ? 'Workers near you' : `${category}s near you`}
              </h1>
              <p className="muted">Verified, rated and available now · nearest first</p>
            </div>
            <div className="view-toggle" role="tablist" aria-label="View">
              <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>☰ List</button>
              <button className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}>⌖ Map</button>
            </div>
          </div>

          <div className="chip-row" role="tablist" aria-label="Service">
            <button className={`chip ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>All</button>
            {SERVICES.map((s) => (
              <button key={s.category} className={`chip ${category === s.category ? 'active' : ''}`} onClick={() => setCategory(s.category)}>
                <span aria-hidden>{s.icon}</span> {s.category}
              </button>
            ))}
          </div>

          {workers.error && <div className="alert alert-error">{workers.error}</div>}
          {view === 'map' && (
            <div style={{ marginBottom: '1rem' }}>
              <DynamicMap markers={workerMarkers} height="420px" />
              <p className="field-hint">Tap a pin to book. Workers share their location while they are online.</p>
            </div>
          )}
          <div className="stack" style={{ gap: '0.75rem', display: view === 'map' ? 'none' : 'flex' }}>
            {workers.loading && !workers.data && <p className="muted">Finding verified workers near you…</p>}
            {workers.data?.length === 0 && (
              <div className="glass card" style={{ textAlign: 'center' }}>
                <div className="service-icon" style={{ margin: '0 auto 0.75rem' }}>🔎</div>
                <h3>No {category === 'All' ? '' : category.toLowerCase()} workers online right now</h3>
                <p className="muted" style={{ marginTop: '0.3rem' }}>Try another service, or check back in a few minutes.</p>
              </div>
            )}
            {workers.data?.map((w) => (
              <div key={w.userId} className="glass worker-card card-hover">
                <div className="avatar" aria-hidden>{initials(w.name)}</div>
                <div style={{ minWidth: 0 }}>
                  <h4>
                    {w.name} <span className="badge badge-green">✔ Verified</span>
                  </h4>
                  <div className="worker-meta">
                    <span>{SERVICE_ICON[w.category]} {w.category}</span>
                    <button className="link-btn" style={{ fontSize: 'inherit', padding: 0 }} onClick={() => setReviewsFor(w)}>
                      <RatingText avg={w.ratingAvg} count={w.ratingCount} />
                    </button>
                    <span>📍 {w.distanceKm !== null ? `${w.distanceKm} km away` : 'distance unknown'}</span>
                  </div>
                </div>
                <div className="worker-price">
                  <div>
                    <strong>{formatRupees(w.dailyRate)}</strong>
                    <span>per day</span>
                  </div>
                  <button
                    onClick={() => (needsAddress ? setShowProfile(true) : setSelectedWorker(w))}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: '0.4rem' }}
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="sticky-side">
          <div className="glass card" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem' }}>Your bookings</h2>
            <div className="tabs">
              <button className={`tab ${tab === 'active' ? 'active' : ''}`} onClick={() => setTab('active')}>
                Ongoing{activeCount ? ` (${activeCount})` : ''}
              </button>
              <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>Past</button>
            </div>

            {bookings.error && <div className="alert alert-error">{bookings.error}</div>}
            {bookings.data?.length === 0 && (
              <p className="muted" style={{ textAlign: 'center', padding: '1rem 0' }}>
                {tab === 'active' ? 'No ongoing bookings. Pick a worker to get started.' : 'No past bookings yet.'}
              </p>
            )}

            <div className="stack" style={{ gap: '0.9rem' }}>
              {bookings.data?.map((b) =>
                tab === 'active' ? (
                  <div key={b.id} className="glass trip-card">
                    <div className="trip-status">{TRIP_HEADLINE[b.status] || b.status}</div>
                    <BookingTimeline status={b.status} />
                    <div className="row" style={{ flexWrap: 'nowrap', margin: '0.5rem 0' }}>
                      <div className="avatar" style={{ width: 42, height: 42, fontSize: '0.95rem' }}>{initials(b.worker.name)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{b.worker.name}</strong>
                        <div className="muted" style={{ fontSize: '0.82rem' }}>
                          {b.category} · {b.worker.pehchaanId} · {formatRupees(b.rate)}/day
                        </div>
                      </div>
                    </div>
                    {b.status !== 'REQUESTED' && (
                      <div style={{ margin: '0.5rem 0' }}>
                        <DynamicMap markers={bookingMarkers(b)} height="150px" />
                        <button className="link-btn" style={{ marginTop: '0.35rem' }} onClick={() => setMapBooking(b)}>Open full map</button>
                      </div>
                    )}
                    <div className="row" style={{ marginTop: '0.5rem' }}>
                      {['ACCEPTED', 'IN_PROGRESS'].includes(b.status) && b.worker.phone && (
                        <a href={`tel:+91${b.worker.phone}`} className="btn btn-dark btn-sm">📞 Call</a>
                      )}
                      {['REQUESTED', 'ACCEPTED'].includes(b.status) && (
                        <button onClick={() => setCancelling(b)} className="btn btn-danger btn-sm">Cancel</button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div key={b.id} className="row-between" style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--line)', alignItems: 'flex-start' }}>
                    <div>
                      <strong>{b.worker.name}</strong>
                      <div className="muted" style={{ fontSize: '0.82rem' }}>
                        {b.category} · {new Date(b.createdAt).toLocaleDateString('en-IN')} · {formatRupees(b.rate)}
                      </div>
                      <div className="row" style={{ marginTop: '0.5rem', gap: '0.5rem' }}>
                        {b.status === 'COMPLETED' && !b.paidAt && (
                          <button onClick={() => setPayBooking(b)} className="btn btn-primary btn-sm">Mark as paid</button>
                        )}
                        {b.status === 'COMPLETED' && !b.review && (
                          <button onClick={() => setRateBooking(b)} className="btn btn-outline btn-sm">★ Rate</button>
                        )}
                      </div>
                      {b.paidAt && (
                        <div className="muted" style={{ fontSize: '0.82rem' }}>
                          Paid by {b.paymentMethod === 'UPI' ? 'UPI' : 'cash'} · {new Date(b.paidAt).toLocaleDateString('en-IN')}
                        </div>
                      )}
                      {b.review && <div className="muted" style={{ fontSize: '0.82rem' }}>You rated {'★'.repeat(b.review.rating)}</div>}
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                )
              )}
            </div>
          </div>
        </aside>
      </div>

      {selectedWorker && (
        <Modal title="Confirm booking" onClose={() => setSelectedWorker(null)}>
          <div className="row" style={{ flexWrap: 'nowrap', marginBottom: '1rem' }}>
            <div className="avatar">{initials(selectedWorker.name)}</div>
            <div>
              <strong>{selectedWorker.name}</strong>
              <div className="muted">
                {selectedWorker.category} · <RatingText avg={selectedWorker.ratingAvg} count={selectedWorker.ratingCount} />
              </div>
            </div>
          </div>
          <div className="glass card-sm stack" style={{ gap: '0.5rem', marginBottom: '1.25rem' }}>
            <div className="row-between"><span className="muted">Where</span><strong style={{ textAlign: 'right' }}>{me?.address}</strong></div>
            <div className="row-between"><span className="muted">Rate</span><strong>{formatRupees(selectedWorker.dailyRate)} / day</strong></div>
            <div className="row-between"><span className="muted">Payment</span><strong>Pay the worker after the job</strong></div>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={confirmBooking} disabled={busy}>
            {busy ? 'Sending request…' : `Request ${selectedWorker.name.split(' ')[0]}`}
          </button>
        </Modal>
      )}

      {cancelling && (
        <ConfirmModal
          title="Cancel booking?"
          message={`${cancelling.worker.name} will be told you cancelled. You can book another worker right away.`}
          confirmLabel="Cancel booking"
          danger
          busy={busy}
          onConfirm={cancelBooking}
          onClose={() => setCancelling(null)}
        />
      )}

      {payBooking && (
        <Modal title="How did you pay?" onClose={() => setPayBooking(null)}>
          <p style={{ marginBottom: '1rem' }}>
            Pay <strong>{payBooking.worker.name}</strong> {formatRupees(payBooking.rate)} directly, then record it here so you both have a receipt.
          </p>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <button className="service-tile" disabled={busy} onClick={() => markPaid('CASH')}>
              <span className="service-icon" aria-hidden>💵</span>
              <strong>Cash</strong>
              <span>Paid in hand</span>
            </button>
            <button className="service-tile" disabled={busy} onClick={() => markPaid('UPI')}>
              <span className="service-icon" aria-hidden>📱</span>
              <strong>UPI</strong>
              <span>GPay, PhonePe, Paytm…</span>
            </button>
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
            flash('success', 'Address saved.');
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
