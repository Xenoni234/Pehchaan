import './globals.css';
import { Suspense } from 'react';
import Link from 'next/link';
import NavUser from '@/components/NavUser';
import Logo from '@/components/Logo';
import { PORTAL_URL } from '@/lib/constants';

export const metadata = {
  title: 'Pehchaan — Book verified workers near you',
  description: 'Book verified electricians, plumbers, carpenters, masons, painters and daily-wage workers near you in minutes.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container header-content">
            <Logo />
            <Suspense fallback={<nav className="nav" />}>
              <NavUser />
            </Suspense>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="container footer-row">
            <span>© {new Date().getFullYear()} Pehchaan · Verified workers, fair work.</span>
            <span>
              <a href={`${PORTAL_URL}/login`}>Worker &amp; contractor portal</a>
              <Link href="/auth?mode=signup&role=BUILDER">For builders</Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
