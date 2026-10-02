import Link from 'next/link';
import { getCurrentUser } from '@/lib/dal';
import { PORTAL_ROLES, ROLE_HOME, ROLE_LABELS } from '@/lib/constants';
import LogoutButton from './LogoutButton';

export default async function NavUser() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <nav className="nav">
        <Link href="/auth?mode=signup" className="nav-link">Sign up</Link>
        <Link href="/auth" className="btn btn-primary btn-sm">Login</Link>
      </nav>
    );
  }

  return (
    <nav className="nav">
      <Link href={ROLE_HOME[user.role]} className="nav-link">{ROLE_LABELS[user.role]} Dashboard</Link>
      {PORTAL_ROLES.includes(user.role) && (
        <a href="/api/auth/portal" className="nav-link">Portal ↗</a>
      )}
      <span className="nav-user">👤 {user.name}</span>
      <LogoutButton />
    </nav>
  );
}
