import AuthForm from './AuthForm';
import { SIGNUP_ROLES } from '@/lib/constants';

export const metadata = { title: 'Log in · Pehchaan' };

export default async function AuthPage({ searchParams }) {
  const params = await searchParams;
  const role = SIGNUP_ROLES.includes(params.role) ? params.role : 'CUSTOMER';
  // Only allow same-site relative redirects.
  const next = typeof params.next === 'string' && params.next.startsWith('/') && !params.next.startsWith('//') ? params.next : null;

  return (
    <main className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '75vh' }}>
      <AuthForm initialMode={params.mode === 'signup' ? 'signup' : 'login'} initialRole={role} next={next} />
    </main>
  );
}
