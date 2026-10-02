import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody } from '@/lib/dal';
import { otpRequestSchema } from '@/lib/validation';
import { issueOtp } from '@/lib/otp';

export async function POST(request) {
  const { data, error } = await parseBody(request, otpRequestSchema);
  if (error) return error;

  try {
    const user = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (!user || !user.isActive) {
      return jsonError('No account found for this number. Please sign up first.', 404);
    }

    const result = await issueOtp(data.phone);
    if (result.error) return jsonError(result.error, 429);

    return NextResponse.json({ sent: true, devCode: result.devCode });
  } catch (err) {
    console.error('OTP request error:', err);
    return jsonError('Could not send the code', 500);
  }
}
