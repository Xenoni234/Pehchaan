import Image from 'next/image';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { PORTAL_URL, SERVICES } from '@/lib/constants';
import ServicePicker from '@/components/ServicePicker';

// Live numbers for the trust strip; the page still renders if the database is unreachable.
async function getStats() {
  try {
    const [verified, online, jobs] = await Promise.all([
      prisma.worker.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.worker.count({ where: { verificationStatus: 'VERIFIED', isOnline: true } }),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
    ]);
    return { verified, online, jobs };
  } catch {
    return null;
  }
}

export default async function Home() {
  const stats = await getStats();

  return (
    <main>
      <div className="container">
        <section className="hero animate-fade-in-up">
          <div>
            <span className="eyebrow">Verified workers · Booked in minutes</span>
            <h1 style={{ marginTop: '0.75rem' }}>
              Skilled help at your door, <span>in minutes.</span>
            </h1>
            <p className="hero-lead">
              Book background-verified electricians, plumbers, carpenters, painters and daily-wage helpers near you.
              See their rating and daily rate before you book.
            </p>
            <ServicePicker />
            {stats && (
              <div className="hero-trust">
                <div><strong>{stats.verified}</strong><span>Verified workers</span></div>
                <div><strong>{stats.online}</strong><span>Online right now</span></div>
                <div><strong>{stats.jobs}</strong><span>Jobs completed</span></div>
              </div>
            )}
          </div>
          <div className="hero-art" role="img" aria-label="Construction workers on site">
            <div className="hero-float">
              <Image src="/images/worker-portrait.jpg" alt="" width={48} height={48} />
              <div style={{ flex: 1 }}>
                <strong style={{ display: 'block' }}>Every worker has a Pehchaan ID</strong>
                <span className="muted">Aadhaar-checked and verified before their first job.</span>
              </div>
              <span className="badge badge-green">✔ Verified</span>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Services</span>
              <h2>What do you need help with?</h2>
            </div>
            <Link href="/customer" className="link-btn">See all workers →</Link>
          </div>
          <div className="service-grid">
            {SERVICES.map((s) => (
              <Link key={s.category} href={`/customer?category=${encodeURIComponent(s.category)}`} className="service-tile">
                <span className="service-icon" aria-hidden>{s.icon}</span>
                <strong>{s.category}</strong>
                <span>{s.blurb}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2>Book in three taps</h2>
            </div>
          </div>
          <div className="grid grid-cols-3">
            {[
              ['Pick a service', 'Choose what you need and see verified workers near you, nearest first, with ratings and daily rates.'],
              ['Book & track', 'The worker accepts your request. Follow the job from accepted to on-site to done, and call them anytime.'],
              ['Pay & rate', 'Pay the worker directly when the job is done, then rate them so the next customer can choose well.'],
            ].map(([title, body], i) => (
              <div className="glass step-card" key={title}>
                <div className="step-num">{i + 1}</div>
                <h3>{title}</h3>
                <p style={{ marginTop: '0.4rem' }}>{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="grid grid-cols-3">
            {[
              ['🪪', 'Background-verified', 'Workers are checked against their Aadhaar and approved by our team before they get a Pehchaan ID.'],
              ['⭐', 'Rated by customers', 'Every completed job can be rated, so you always see real feedback before booking.'],
              ['🤝', 'Fair to workers', 'Workers set their own daily rate and get paid directly — no hidden cuts.'],
            ].map(([icon, title, body]) => (
              <div className="glass card" key={title}>
                <div className="service-icon" style={{ marginBottom: '0.9rem' }}>{icon}</div>
                <h3>{title}</h3>
                <p style={{ marginTop: '0.4rem' }}>{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="worker-band">
            <div>
              <span className="eyebrow" style={{ color: '#f0b49c' }}>For workers & contractors</span>
              <h2 style={{ marginTop: '0.4rem' }}>Your identity. Your work. Your future.</h2>
              <p>
                Get your Pehchaan ID, take jobs from customers nearby, mark site attendance, track wages and apply for
                government welfare schemes — all in the Pehchaan Portal.
              </p>
            </div>
            <div className="row">
              <Link href="/auth?mode=signup&role=WORKER" className="btn btn-primary btn-lg">Join as a worker</Link>
              <a href={`${PORTAL_URL}/login`} className="btn btn-outline btn-lg">Open portal</a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
