import 'server-only';
import crypto from 'node:crypto';

// Keyed hash so the raw Aadhaar number is never stored but duplicates can still be detected.
export function hashAadhaar(aadhaar) {
  const secret = process.env.AADHAAR_SECRET;
  if (!secret || secret.length < 32) throw new Error('AADHAAR_SECRET must be set (at least 32 characters)');
  return crypto.createHmac('sha256', secret).update(aadhaar.replace(/\s/g, '')).digest('hex');
}

export function maskAadhaar(last4) {
  return last4 ? `XXXX-XXXX-${last4}` : 'Not provided';
}
