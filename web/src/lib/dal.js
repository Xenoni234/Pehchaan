import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import prisma from './prisma';
import { createSupabaseServerClient } from './supabase/server';

/**
 * Verified Supabase Auth claims for this request, or null.
 * Browsers on this site send the session cookie; the worker portal (another origin) sends
 * `Authorization: Bearer <access token>` from the same Supabase project.
 */
export const getSession = cache(async () => {
  const bearer = (await headers()).get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  let result;
  if (bearer) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    result = await supabase.auth.getClaims(bearer);
  } else {
    const supabase = await createSupabaseServerClient();
    result = await supabase.auth.getClaims();
  }
  const { data, error } = result;
  if (error || !data?.claims?.sub) return null;
  return { userId: data.claims.sub, role: data.claims.app_metadata?.role ?? null };
});

/** The signed-in user's `users` row with role profiles. The role comes from the database. */
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { worker: true, contractor: true, builder: true },
  });
  if (!user || !user.isActive) return null;
  return user;
});

export function jsonError(message, status) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * For route handlers. Returns `{ user }` when the caller is signed in (and has one of `roles`,
 * if given), otherwise `{ error }` holding a 401/403 response to return as-is.
 */
export async function requireUser(roles) {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError('Please log in to continue', 401) };
  if (roles && !roles.includes(user.role)) {
    return { error: jsonError('You do not have access to this resource', 403) };
  }
  return { user };
}

/** Parse a JSON body against a zod schema. Returns `{ data }` or `{ error }`. */
export async function parseBody(request, schema) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { error: jsonError('Invalid JSON body', 400) };
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    return { error: jsonError(result.error.issues[0]?.message || 'Invalid input', 400) };
  }
  return { data: result.data };
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    latitude: user.latitude,
    longitude: user.longitude,
  };
}

/** Prisma Decimal (or null) → JS number. */
export function num(value) {
  return value === null || value === undefined ? null : Number(value);
}
