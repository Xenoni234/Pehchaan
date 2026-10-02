import './globals.css';
import { Suspense } from 'react';
import Link from 'next/link';
import NavUser from '@/components/NavUser';

export const metadata = {
  title: 'Pehchaan - Empowering Blue Collar Workers',
  description: 'Book laborers, carpenters, electricians, and more. A verified platform for daily wage workers.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>
          <div className="container header-content">
            <Link href="/" className="logo">
              Pehchaan<span className="text-gradient">.</span>
            </Link>
            <Suspense fallback={<nav className="nav" />}>
              <NavUser />
            </Suspense>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
