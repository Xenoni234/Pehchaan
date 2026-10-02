import 'server-only';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import prisma from './prisma';

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;

export function isOtpDevMode() {
  return process.env.NODE_ENV !== 'production' || process.env.OTP_DEV_MODE === 'true';
}

/**
 * Creates a one-time code for `phone`. Plug a real SMS provider (MSG91, Twilio) in here;
 * until then the code is logged and, in dev mode, returned to the caller.
 */
export async function issueOtp(phone) {
  const latest = await prisma.otpCode.findFirst({
    where: { phone },
    orderBy: { createdAt: 'desc' },
  });
  if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    return { error: 'Please wait 30 seconds before requesting another code' };
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  await prisma.otpCode.create({
    data: {
      phone,
      codeHash: await bcrypt.hash(code, 8),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  });

  if (isOtpDevMode()) {
    console.log(`[OTP] ${phone}: ${code}`);
    return { devCode: code };
  }
  return {};
}

export async function verifyOtp(phone, code) {
  const otp = await prisma.otpCode.findFirst({
    where: { phone, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp) return { error: 'Code expired or not found. Request a new one.' };
  if (otp.attempts >= MAX_ATTEMPTS) return { error: 'Too many attempts. Request a new code.' };

  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) {
    await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return { error: 'Incorrect code' };
  }
  await prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  return { ok: true };
}
