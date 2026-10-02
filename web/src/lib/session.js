import 'server-only';
import { cookies } from 'next/headers';
import { encrypt } from './session-token';
import { SESSION_COOKIE } from './constants';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function createSession(user) {
  const expiresAt = new Date(Date.now() + SEVEN_DAYS_MS);
  const token = await encrypt({ userId: user.id, role: user.role });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
