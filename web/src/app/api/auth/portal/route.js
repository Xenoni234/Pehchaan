import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/dal';
import { portalHandoffUrl, requestOrigin } from '@/lib/auth-handoff';
import { PORTAL_ROLES } from '@/lib/constants';

// GET /api/auth/portal — opens the worker portal already signed in as the current user.
export async function GET(request) {
  const origin = requestOrigin(request);
  const user = await getCurrentUser();
  if (!user || !PORTAL_ROLES.includes(user.role)) {
    return NextResponse.redirect(new URL('/auth', origin));
  }
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getSession(); // identity already verified by getCurrentUser()
  if (!data.session) return NextResponse.redirect(new URL('/auth', origin));
  return NextResponse.redirect(new URL(portalHandoffUrl(data.session), origin));
}
