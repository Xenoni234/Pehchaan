'use client';
import { usePolling } from '@/hooks/usePolling';

const LANG_NAMES = { hi: 'Hindi', mr: 'Marathi', bho: 'Bhojpuri' };

// The voice pilot targets promised in the Round 1 submission, measured on live data.
export default function VoiceMetrics() {
  const { data, error, loading } = usePolling('/api/admin/voice-metrics', 30000);
  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;
  const { targets, usage, periodDays } = data;
  return (
    <div className="stack">
      <div className="grid grid-cols-4">
        {targets.map((t) => {
          const tone = t.met === true ? 'var(--success)' : t.met === false ? 'var(--warning)' : 'var(--muted)';
          return (
            <div key={t.key} className="glass card-sm" style={{ borderTop: `3px solid ${tone}` }}>
              <div className="muted" style={{ fontSize: '0.85rem' }}>{t.label}</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 800, margin: '0.35rem 0' }}>
                {t.value == null ? '—' : `${t.value}${t.unit === '%' ? '%' : ` ${t.unit}`}`}
              </div>
              <div style={{ fontSize: '0.85rem' }}>
                Target {t.target}
                {t.met != null && <strong style={{ color: tone, marginLeft: 6 }}>{t.met ? '✓ on track' : 'below target'}</strong>}
              </div>
              <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>{t.detail}</div>
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ fontSize: '0.9rem' }}>
        Last {periodDays} days · {usage.interactions} voice actions
        {Object.keys(usage.byLanguage).length > 0 && ` (${Object.entries(usage.byLanguage).map(([l, n]) => `${LANG_NAMES[l] || l} ${n}`).join(', ')})`}
        {' '}· {usage.consents} spoken consents · {usage.phoneCalls} phone-line calls. Audio is never stored; only transcripts and records.
      </p>
    </div>
  );
}
