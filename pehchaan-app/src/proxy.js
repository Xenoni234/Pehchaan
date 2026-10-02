import { NextResponse } from 'next/server';
import { decrypt } from '@/lib/session-token';
import { ROLE_HOME, SESSION_COOKIE } from '@/lib/constants';

// Optimistic, cookie-only checks. Pages and API routes still verify the user against the database.
const DASHBOARD_ROLE = Object.fromEntries(Object.entries(ROLE_HOME).map(([role, path]) => [path, role]));

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  const dashboard = Object.keys(DASHBOARD_ROLE).find(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (dashboard) {
    if (!session?.userId) {
      const url = new URL('/auth', request.nextUrl);
      url.searchParams.set('next', pathname + search);
      return NextResponse.redirect(url);
    }
    if (DASHBOARD_ROLE[dashboard] !== session.role) {
      return NextResponse.redirect(new URL(ROLE_HOME[session.role] || '/', request.nextUrl));
    }
  }

  if (pathname === '/auth' && session?.userId && ROLE_HOME[session.role]) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)'],
};
