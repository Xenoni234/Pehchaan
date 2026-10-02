import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/session';
import { jsonError, parseBody, publicUser } from '@/lib/dal';
import { loginSchema } from '@/lib/validation';
import { ROLE_HOME } from '@/lib/constants';

export async function POST(request) {
  const { data, error } = await parseBody(request, loginSchema);
  if (error) return error;

  try {
    const user = await prisma.user.findUnique({ where: { phone: data.phone } });
    const valid = user?.passwordHash && user.isActive && (await bcrypt.compare(data.password, user.passwordHash));
    if (!valid) return jsonError('Incorrect phone number or password', 401);

    await createSession(user);
    return NextResponse.json({ user: publicUser(user), redirectTo: ROLE_HOME[user.role] });
  } catch (err) {
    console.error('Login error:', err);
    return jsonError('Login failed', 500);
  }
}
