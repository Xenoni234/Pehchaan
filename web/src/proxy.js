import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { PORTAL_ROLES, PORTAL_URL, ROLE_HOME } from '@/lib/constants';
import { requestOrigin } from '@/lib/auth-handoff';

// 1. /api: CORS for the worker portal, which calls the jobs/attendance/payout APIs with a Bearer token.
// 2. Pages: refreshes the Supabase session cookies and does optimistic, role-based redirects.
//    Pages and API routes still verify the user against the database.

const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '600',
  Vary: 'Origin',
};

function handleApi(request) {
  const origin = request.headers.get('origin');
  // Behind the docker gateway the portal is same-origin (PORTAL_URL is "/portal") and needs no CORS.
  const allowed = /^https?:\/\//.test(PORTAL_URL) && origin === new URL(PORTAL_URL).origin;
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: { ...(allowed && { 'Access-Control-Allow-Origin': origin }), ...CORS_HEADERS },
    });
  }
  const response = NextResponse.next();
  if (allowed) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    Object.entries(CORS_HEADERS).forEach(([key, value]) => response.headers.set(key, value));
  }
  return response;
}

// Web dashboards and the role allowed on each. Workers and contractors live in the worker portal.
const DASHBOARDS = { '/customer': 'CUSTOMER', '/builder': 'BUILDER', '/admin': 'ADMIN' };
const PORTAL_PATHS = ['/worker', '/contractor'];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith('/api/')) return handleApi(request);

  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const role = claims?.app_metadata?.role;

  const origin = requestOrigin(request);

  // Redirects must carry any refreshed auth cookies along.
  const redirect = (path) => {
    const res = NextResponse.redirect(new URL(path, origin));
    response.cookies.getAll().forEach((cookie) => res.cookies.set(cookie));
    return res;
  };

  // Old /worker and /contractor links: hand workers and contractors over to the portal.
  if (PORTAL_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (claims && PORTAL_ROLES.includes(role)) return redirect('/api/auth/portal');
    return NextResponse.redirect(new URL(`${PORTAL_URL}/login`, origin));
  }

  const dashboard = Object.keys(DASHBOARDS).find((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (dashboard) {
    if (!claims) return redirect(`/auth?next=${encodeURIComponent(pathname + search)}`);
    if (DASHBOARDS[dashboard] !== role) return redirect(ROLE_HOME[role] || '/');
  }

  if (pathname === '/auth' && claims && ROLE_HOME[role]) {
    return redirect(ROLE_HOME[role]);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|jpeg|webp)$).*)'],
};
