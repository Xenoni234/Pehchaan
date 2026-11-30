import Link from 'next/link';

// Same fingerprint mark as the Pehchaan Portal (worker-portal/src/components/AppUI.tsx).
export function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" width="100%" height="100%">
      <path d="M7 26V14a9 9 0 0 1 18 0v12M12 25V14a4 4 0 0 1 8 0v12M16 16v10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M3 19v-5a13 13 0 0 1 26 0v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Pehchaan home">
      <span className="logo-mark"><LogoMark /></span>
      <span>
        Pehchaan
        <small>YOUR WORK. YOUR WORTH.</small>
      </span>
    </Link>
  );
}
