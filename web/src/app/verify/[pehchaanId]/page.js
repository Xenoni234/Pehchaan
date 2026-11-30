import Link from 'next/link';
import prisma from '@/lib/prisma';
import { SERVICE_ICON } from '@/lib/constants';

// Public page behind the QR code on every Pehchaan ID card. Shows only what an employer needs
// to trust the card: name, trade, verification and rating. No phone, address or Aadhaar.
export async function generateMetadata({ params }) {
  const { pehchaanId } = await params;
  return { title: `Verify ${decodeURIComponent(pehchaanId)} · Pehchaan` };
}

async function findWorker(pehchaanId) {
  try {
    return await prisma.worker.findUnique({
      where: { pehchaanId },
      include: {
        workerSkills: { where: { verificationStatus: 'VERIFIED' }, include: { skill: true } },
        employments: { where: { employmentStatus: { in: ['ACTIVE', 'COMPLETED'] } }, select: { id: true } },
      },
    });
  } catch {
    return undefined; // database unreachable
  }
}

export default async function VerifyPage({ params }) {
  const { pehchaanId: raw } = await params;
  const pehchaanId = decodeURIComponent(raw).toUpperCase();
  const worker = await findWorker(pehchaanId);
  const verified = worker?.verificationStatus === 'VERIFIED';

  return (
    <main className="container" style={{ maxWidth: 560 }}>
      <div className="glass card animate-fade-in-up" style={{ textAlign: 'center' }}>
        <span className="eyebrow">Pehchaan ID check</span>
        {worker === undefined && (
          <>
            <h1 style={{ fontSize: '1.7rem', margin: '0.6rem 0' }}>We couldn&apos;t check this ID right now</h1>
            <p>Please try again in a moment.</p>
          </>
        )}
        {worker === null && (
          <>
            <div className="service-icon" style={{ margin: '1rem auto', background: 'var(--danger-soft)' }}>✕</div>
            <h1 style={{ fontSize: '1.7rem' }}>No worker found</h1>
            <p><strong>{pehchaanId}</strong> is not a valid Pehchaan ID. Do not rely on this card.</p>
          </>
        )}
        {worker && (
          <>
            <div
              className="service-icon"
              style={{ margin: '1rem auto', width: 64, height: 64, fontSize: '2rem', background: verified ? 'var(--success-soft)' : 'var(--warning-soft)' }}
            >
              {verified ? '✔' : '!'}
            </div>
            <h1 style={{ fontSize: '1.9rem', marginBottom: '0.25rem' }}>{worker.name}</h1>
            <p style={{ marginBottom: '1rem' }}>
              {SERVICE_ICON[worker.category] || '👷'} {worker.category} · {pehchaanId}
            </p>
            <span className={`badge ${verified ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: '0.85rem' }}>
              {verified ? 'Verified by Pehchaan' : 'Verification not complete'}
            </span>
            <div className="stack" style={{ gap: '0.6rem', marginTop: '1.5rem', textAlign: 'left' }}>
              {[
                ['Verified on', worker.verifiedAt ? new Date(worker.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
                ['Customer rating', worker.ratingCount ? `${worker.ratingAvg.toFixed(1)} ★ from ${worker.ratingCount} review(s)` : 'No reviews yet'],
                ['Work records', `${worker.employments.length} site assignment(s)`],
                ['Verified skills', worker.workerSkills.map((s) => s.skill.name).join(', ') || '—'],
              ].map(([k, v]) => (
                <div key={k} className="row-between" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '0.6rem' }}>
                  <span className="muted">{k}</span>
                  <strong style={{ textAlign: 'right' }}>{v}</strong>
                </div>
              ))}
            </div>
            <p className="muted" style={{ marginTop: '1.25rem' }}>
              Personal details such as phone, address and Aadhaar are never shown here.
            </p>
          </>
        )}
        <Link href="/" className="btn btn-outline" style={{ marginTop: '1.25rem' }}>Go to Pehchaan</Link>
      </div>
    </main>
  );
}
