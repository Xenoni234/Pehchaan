import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/dal';
import { portalHandoffUrl } from '@/lib/auth-handoff';
import { PORTAL_ROLES } from '@/lib/constants';

// GET /api/auth/portal — opens the worker portal already signed in as the current user.
export async function GET(request) {
  const user = await getCurrentUser();
  if (!user || !PORTAL_ROLES.includes(user.role)) {
    return NextResponse.redirect(new URL('/auth', request.url));
  }
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getSession(); // identity already verified by getCurrentUser()
  if (!data.session) return NextResponse.redirect(new URL('/auth', request.url));
  return NextResponse.redirect(new URL(portalHandoffUrl(data.session), request.url));
}
