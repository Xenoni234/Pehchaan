import 'server-only';
import crypto from 'node:crypto';

// Keyed hash so the raw Aadhaar number is never stored but duplicates can still be detected.
export function hashAadhaar(aadhaar) {
  return crypto
    .createHmac('sha256', process.env.AADHAAR_SECRET || process.env.SESSION_SECRET || '')
    .update(aadhaar.replace(/\s/g, ''))
    .digest('hex');
}

export function maskAadhaar(last4) {
  return `XXXX-XXXX-${last4}`;
}
