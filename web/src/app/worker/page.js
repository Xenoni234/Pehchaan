'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { api, getBrowserLocation } from '@/lib/api-client';
import { usePolling } from '@/hooks/usePolling';
import { ATTENDANCE_RADIUS_M, formatRupees } from '@/lib/constants';
import Modal from '@/components/Modal';
import ProfileModal from '@/components/ProfileModal';
import { RatingText } from '@/components/StarRating';
import BookingTimeline, { StatusBadge } from '@/components/BookingTimeline';

const DynamicMap = dynamic(() => import('@/components/Map'), { ssr: false });

const NEXT_ACTION = {
  ACCEPTED: { action: 'START', label: '▶ Start job' },
  IN_PROGRESS: { action: 'COMPLETE', label: '✔ Mark completed' },
};

export default function WorkerDashboard() {
  const [isSelfDay, setIsSelfDay] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mapSite, setMapSite] = useState(null);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);

  const dash = usePolling('/api/worker', 10000);
  const profile = usePolling('/api/profile', 0);
  const bookings = usePolling(`/api/bookings?scope=${showHistory ? 'history' : 'active'}`, 5000);

  const worker = dash.data?.worker;
  const verified = worker?.verificationStatus === 'VERIFIED';

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const toggleOnline = () =>
    run('online', async () => {
      const res = await api('/api/worker/status', { method: 'PATCH', body: { isOnline: !worker.isOnline } });
      if (!res.ok) flash('error', res.error);
      dash.reload();
    });

  const bookingAction = (booking, action) =>
    run(booking.id, async () => {
      const res = await api(`/api/bookings/${booking.id}`, { method: 'PATCH', body: { action } });
      if (!res.ok) flash('error', res.error);
      else if (action === 'COMPLETE') flash('success', `Job completed. ${formatRupees(booking.rate)} added to your earnings.`);
      bookings.reload();
      dash.reload();
    });

  const markAttendance = (site) =>
    run(site.employmentId, async () => {
      try {
        const coords = await getBrowserLocation();
        const res = await api('/api/worker/attendance', { method: 'POST', body: { employmentId: site.employmentId, ...coords } });
        if (!res.ok) flash('error', res.error);
        else flash('success', `Attendance marked at ${site.name} (${res.data.distanceMeters} m from site).`);
      } catch (err) {
        flash('error', err.message);
      }
      dash.reload();
    });

  const requestPayout = () =>
    run('payout', async () => {
      const res = await api('/api/worker/payouts', { method: 'POST' });
      if (!res.ok) flash('error', res.error);
      else flash('success', `Payout of ${formatRupees(res.data.total)} requested. Your contractor will see it in the portal.`);
      dash.reload();
    });

  if (dash.loading && !dash.data) {
    return <main className="container"><p>Loading dashboard…</p></main>;
  }
  if (!worker) {
    return <main className="container"><div className="alert alert-error">{dash.error || 'Could not load your dashboard.'}</div></main>;
  }

  const requests = bookings.data?.filter((b) => b.status === 'REQUESTED') || [];
  const activeJobs = bookings.data?.filter((b) => b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS') || [];
  const site = dash.data.siteEarnings;

  return (
    <main className="container animate-fade-in-up">
      <div className="page-header">
        <div>
          <h1 className="text-gradient">Worker Dashboard</h1>
          <p>
            Welcome, {worker.name}!{' '}
            {verified ? <span className="badge badge-green">Pehchaan ID {worker.pehchaanId}</span> : <span className="badge badge-amber">{worker.verificationStatus}</span>}{' '}
            <RatingText avg={worker.ratingAvg} count={worker.ratingCount} />
          </p>
        </div>
        <div className="row">
          <a href="/api/auth/portal" className="btn btn-outline">🪪 Open Portal</a>
          <button onClick={() => setShowProfile(true)} className="btn btn-outline" disabled={!profile.data}>👤 My Profile</button>
          <div className="tabs" style={{ marginBottom: 0, minWidth: 240 }}>
            <button className={`tab ${isSelfDay ? 'active' : ''}`} onClick={() => setIsSelfDay(true)}>Self Day</button>
            <button className={`tab ${!isSelfDay ? 'active' : ''}`} onClick={() => setIsSelfDay(false)}>Site Day</button>
          </div>
        </div>
      </div>

      {worker.verificationStatus === 'PENDING' && (
        <div className="alert alert-warning">
          ⏳ Your background verification is in progress. You&apos;ll get your Pehchaan ID and can start taking jobs once an admin approves it.
        </div>
      )}
      {worker.verificationStatus === 'REJECTED' && (
        <div className="alert alert-error">Verification was rejected: {worker.rejectionReason}. Please contact support.</div>
      )}
      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

      {isSelfDay ? (
        <div className="grid grid-cols-2">
          <section className="glass card">
            <div className="row-between">
              <h2 className="section-title" style={{ margin: 0 }}>Self Day Mode</h2>
              <button
                className={`btn btn-sm ${worker.isOnline ? 'btn-danger' : 'btn-success'}`}
                onClick={toggleOnline}
                disabled={!verified || busy === 'online'}
              >
                {worker.isOnline ? 'Go Offline' : 'Go Online'}
              </button>
            </div>
            <p style={{ margin: '1rem 0 1.5rem' }}>
              {worker.isOnline ? '🟢 You are online and visible to nearby customers.' : '🔴 You are offline. Go online to receive requests.'}
            </p>

            <div className="tabs">
              <button className={`tab ${!showHistory ? 'active' : ''}`} onClick={() => setShowHistory(false)}>Requests & jobs</button>
              <button className={`tab ${showHistory ? 'active' : ''}`} onClick={() => setShowHistory(true)}>History</button>
            </div>

            {bookings.error && <div className="alert alert-error">{bookings.error}</div>}

            {!showHistory && (
              <div className="stack">
                {requests.length === 0 && activeJobs.length === 0 && <p className="muted">Waiting for nearby requests…</p>}

                {requests.map((b) => (
                  <div key={b.id} className="glass card-sm" style={{ borderLeft: '4px solid var(--accent)' }}>
                    <h3 style={{ fontSize: '1.2rem' }}>New Request! 🔔</h3>
                    <p>Customer: {b.customer.name}</p>
                    <p className="muted">📍 {b.address}</p>
                    <p style={{ color: 'var(--accent)' }}>Rate: {formatRupees(b.rate)}</p>
                    <div className="row" style={{ marginTop: '0.75rem' }}>
                      <button className="btn btn-primary btn-sm" disabled={busy === b.id} onClick={() => bookingAction(b, 'ACCEPT')}>Accept</button>
                      <button className="btn btn-outline btn-sm" disabled={busy === b.id} onClick={() => bookingAction(b, 'DECLINE')}>Decline</button>
                    </div>
                  </div>
                ))}

                {activeJobs.map((b) => (
                  <div key={b.id} className="glass card-sm" style={{ borderLeft: '4px solid var(--primary)' }}>
                    <div className="row-between">
                      <h3 style={{ fontSize: '1.2rem' }}>Job for {b.customer.name}</h3>
                      <StatusBadge status={b.status} />
                    </div>
                    <BookingTimeline status={b.status} />
                    <p className="muted">📍 {b.address} · {formatRupees(b.rate)}</p>
                    <div style={{ margin: '0.75rem 0' }}>
                      <DynamicMap markers={[{ position: [b.customer.latitude, b.customer.longitude], label: b.customer.name }]} height="150px" />
                    </div>
                    <div className="row">
                      <button className="btn btn-primary btn-sm" disabled={busy === b.id} onClick={() => bookingAction(b, NEXT_ACTION[b.status].action)}>
                        {NEXT_ACTION[b.status].label}
                      </button>
                      <a href={`tel:+91${b.customer.phone}`} className="btn btn-outline btn-sm">📞 Call customer</a>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showHistory && (
              <div className="stack">
                {bookings.data?.length === 0 && <p className="muted">No past jobs yet.</p>}
                {bookings.data?.map((b) => (
                  <div key={b.id} className="glass card-sm row-between">
                    <div>
                      <strong>{b.customer.name}</strong>
                      <p className="muted">{new Date(b.createdAt).toLocaleDateString('en-IN')} · {formatRupees(b.rate)}</p>
                      {b.review && <p className="muted">Rated {'★'.repeat(b.review.rating)} {b.review.comment && `“${b.review.comment}”`}</p>}
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="stack" style={{ gap: '2rem' }}>
            <section className="glass card">
              <h2 className="section-title">Job Earnings</h2>
              <div className="stat">{formatRupees(dash.data.earnings.bookingToday)}</div>
              <p className="muted">Today · {formatRupees(dash.data.earnings.bookingTotal)} all time</p>
            </section>

            <section className="glass card">
              <h2 className="section-title">Govt Schemes for You</h2>
              <ul className="stack" style={{ listStyle: 'none' }}>
                {[
                  { name: 'e-Shram Card Registration', url: 'https://eshram.gov.in/' },
                  { name: 'PM Shram Yogi Maan-dhan (Pension)', url: 'https://maandhan.in/' },
                  { name: 'PM SVANidhi Scheme', url: 'https://pmsvanidhi.mohua.gov.in/' },
                ].map((s) => (
                  <li key={s.url} className="glass card-sm row-between">
                    <span>{s.name}</span>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">Apply</a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2">
          <section className="glass card">
            <h2 className="section-title">Site Day Mode 🏢</h2>
            {dash.data.sites.length === 0 && <p className="muted">No active site assignments. A contractor can add you to their workforce from the Pehchaan portal.</p>}
            <div className="stack">
              {dash.data.sites.map((s) => (
                <div key={s.employmentId} className="glass card-sm">
                  <div className="row-between">
                    <div>
                      <h3 style={{ fontSize: '1.2rem' }}>{s.name}</h3>
                      <p className="muted">{s.roleTitle} · {s.location} · {s.contractorName} · {formatRupees(s.dailyWage)}/day</p>
                    </div>
                    <button className="link-btn" onClick={() => setMapSite(s)}>🔍 Enlarge map</button>
                  </div>
                  {s.latitude !== null && (
                    <div style={{ margin: '0.75rem 0' }}>
                      <DynamicMap markers={[{ position: [s.latitude, s.longitude], label: s.name }]} radius={ATTENDANCE_RADIUS_M} height="180px" />
                    </div>
                  )}
                  {s.markedToday ? (
                    <div className="alert alert-success" style={{ margin: 0 }}>✔ Attendance marked for today</div>
                  ) : s.latitude === null ? (
                    <p className="muted">This site has no GPS location; your contractor marks attendance in the portal.</p>
                  ) : (
                    <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy === s.employmentId} onClick={() => markAttendance(s)}>
                      {busy === s.employmentId ? 'Checking location…' : 'Mark Attendance (GPS Verified)'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="glass card">
            <h2 className="section-title">Site Earnings</h2>
            <div className="stat">{formatRupees(site.unpaidWages)}</div>
            <p className="muted">Unrequested wages · {site.unpaidDays} day(s)</p>
            <p className="muted" style={{ marginTop: '0.5rem' }}>
              Awaiting payment: {formatRupees(site.pendingPayouts)} · Paid: {formatRupees(site.paidWages)}
            </p>
            <button className="btn btn-outline" style={{ marginTop: '1.25rem', width: '100%' }} disabled={site.unpaidDays === 0 || busy === 'payout'} onClick={requestPayout}>
              Request Payout
            </button>

            {dash.data.payouts.length > 0 && (
              <table className="table" style={{ marginTop: '1.5rem' }}>
                <thead><tr><th>Site</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {dash.data.payouts.map((p) => (
                    <tr key={p.id}>
                      <td>{p.siteName}</td>
                      <td>{formatRupees(p.amount)}</td>
                      <td><span className={`badge ${p.status === 'PAID' ? 'badge-green' : 'badge-amber'}`}>{p.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}

      {mapSite && (
        <Modal title={`Site: ${mapSite.name}`} onClose={() => setMapSite(null)} large>
          <div style={{ flexGrow: 1 }}>
            <DynamicMap markers={[{ position: [mapSite.latitude, mapSite.longitude], label: mapSite.name }]} radius={ATTENDANCE_RADIUS_M} height="100%" />
          </div>
        </Modal>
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
