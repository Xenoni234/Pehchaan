import { PORTAL_URL } from '@/lib/constants';
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <section className="container">
        <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto', paddingBottom: '4rem' }} className="animate-fade-in-up">
          <h1>
            Empowering the <br />
            <span className="text-gradient">Blue Collar Workforce</span>
          </h1>
          <p style={{ marginBottom: '2rem' }}>
            Pehchaan connects skilled laborers with customers, contractors, and builders.
            Get verified, find reliable work, and build your digital identity today.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link href="/auth?mode=signup&role=WORKER" className="btn btn-primary">
              Join as Worker
            </Link>
            <Link href="/customer" className="btn btn-outline">
              Hire Now
            </Link>
          </div>
          <p style={{ marginTop: '1.25rem', fontSize: '0.95rem' }}>
            Worker or contractor? <a href={PORTAL_URL + '/login'} style={{ color: 'var(--primary)' }}>Open the Pehchaan Portal</a> for your ID card, site work, wages and schemes.
          </p>
        </div>

        <div className="grid grid-cols-4 animate-fade-in-up delay-200" style={{ marginTop: '3rem' }}>
          
          {/* Customer Card */}
          <Link href="/auth?mode=signup&role=CUSTOMER" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="glass card-hover" style={{ padding: '2rem', textAlign: 'center', height: '100%', transition: 'transform 0.3s ease' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👤</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Customer</h3>
              <p style={{ fontSize: '0.9rem' }}>Hire verified workers for day jobs instantly. Secure and reliable.</p>
            </div>
          </Link>

          {/* Worker Card */}
          <Link href="/auth?mode=signup&role=WORKER" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="glass card-hover" style={{ padding: '2rem', textAlign: 'center', height: '100%', transition: 'transform 0.3s ease' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👷</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Worker</h3>
              <p style={{ fontSize: '0.9rem' }}>Get a Pehchaan ID. Toggle availability and find nearby jobs.</p>
            </div>
          </Link>

          {/* Contractor Card */}
          <Link href="/auth?mode=signup&role=CONTRACTOR" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="glass card-hover" style={{ padding: '2rem', textAlign: 'center', height: '100%', transition: 'transform 0.3s ease' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏗️</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Contractor</h3>
              <p style={{ fontSize: '0.9rem' }}>Manage your site workers, track attendance, and handle payments.</p>
            </div>
          </Link>

          {/* Builder Card */}
          <Link href="/auth?mode=signup&role=BUILDER" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="glass card-hover" style={{ padding: '2rem', textAlign: 'center', height: '100%', transition: 'transform 0.3s ease' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏢</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Builder</h3>
              <p style={{ fontSize: '0.9rem' }}>Hire top-rated contractors and teams for your large scale projects.</p>
            </div>
          </Link>
          
        </div>
      </section>
    </main>
  );
}
