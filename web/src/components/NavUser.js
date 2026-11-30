import Link from 'next/link';
import { getCurrentUser } from '@/lib/dal';
import { PORTAL_ROLES, PORTAL_URL, ROLE_HOME } from '@/lib/constants';
import LogoutButton from './LogoutButton';

const HOME_LABEL = { CUSTOMER: 'My bookings', BUILDER: 'Builder dashboard', ADMIN: 'Admin' };

export default async function NavUser() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <nav className="nav">
        <a href={`${PORTAL_URL}/login`} className="nav-link">For workers</a>
        <Link href="/auth" className="nav-link">Log in</Link>
        <Link href="/auth?mode=signup" className="btn btn-primary btn-sm">Sign up</Link>
      </nav>
    );
  }

  return (
    <nav className="nav">
      {user.role === 'CUSTOMER' && <Link href="/customer" className="btn btn-primary btn-sm">Book a worker</Link>}
      {PORTAL_ROLES.includes(user.role) ? (
        <a href="/api/auth/portal" className="nav-link">Open my portal ↗</a>
      ) : (
        <Link href={ROLE_HOME[user.role]} className="nav-link">{HOME_LABEL[user.role]}</Link>
      )}
      <span className="nav-user">{user.name}</span>
      <LogoutButton />
    </nav>
  );
}
