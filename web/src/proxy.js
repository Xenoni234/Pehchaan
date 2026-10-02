import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { ROLE_HOME } from '@/lib/constants';

// Refreshes the Supabase session cookies and does optimistic, role-based redirects.
// Pages and API routes still verify the user against the database.
const DASHBOARD_ROLE = Object.fromEntries(Object.entries(ROLE_HOME).map(([role, path]) => [path, role]));

export async function proxy(request) {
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

  // Redirects must carry any refreshed auth cookies along.
  const redirect = (path) => {
    const res = NextResponse.redirect(new URL(path, request.nextUrl));
    response.cookies.getAll().forEach((cookie) => res.cookies.set(cookie));
    return res;
  };

  const { pathname, search } = request.nextUrl;
  const dashboard = Object.keys(DASHBOARD_ROLE).find(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (dashboard) {
    if (!claims) return redirect(`/auth?next=${encodeURIComponent(pathname + search)}`);
    if (DASHBOARD_ROLE[dashboard] !== role) return redirect(ROLE_HOME[role] || '/');
  }

  if (pathname === '/auth' && claims && ROLE_HOME[role]) {
    return redirect(ROLE_HOME[role]);
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|jpeg|webp)$).*)'],
};
