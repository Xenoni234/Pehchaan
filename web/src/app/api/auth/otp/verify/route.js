import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/session';
import { jsonError, parseBody, publicUser } from '@/lib/dal';
import { otpVerifySchema } from '@/lib/validation';
import { verifyOtp } from '@/lib/otp';
import { ROLE_HOME } from '@/lib/constants';

export async function POST(request) {
  const { data, error } = await parseBody(request, otpVerifySchema);
  if (error) return error;

  try {
    const result = await verifyOtp(data.phone, data.code);
    if (result.error) return jsonError(result.error, 401);

    const user = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (!user || !user.isActive) return jsonError('Account not found', 404);

    await createSession(user);
    return NextResponse.json({ user: publicUser(user), redirectTo: ROLE_HOME[user.role] });
  } catch (err) {
    console.error('OTP verify error:', err);
    return jsonError('Verification failed', 500);
  }
}
