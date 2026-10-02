import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { jsonError, parseBody, publicUser } from '@/lib/dal';
import { loginSchema } from '@/lib/validation';
import { loginDestinations } from '@/lib/auth-handoff';

export async function POST(request) {
  const { data, error } = await parseBody(request, loginSchema);
  if (error) return error;

  const supabase = await createSupabaseServerClient();
  const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });
  if (signInError) return jsonError('Incorrect email or password', 401);

  const user = await prisma.user.findUnique({ where: { id: signedIn.user.id } });
  if (!user || !user.isActive) {
    await supabase.auth.signOut();
    return jsonError('This account is not set up for Pehchaan. Please contact support.', 403);
  }

  return NextResponse.json({ user: publicUser(user), ...loginDestinations(user.role) });
}
