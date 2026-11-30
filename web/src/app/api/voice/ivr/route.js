import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { jsonError } from '@/lib/dal';
import { handleIvrEvent } from '@/lib/voice/ivr';
import { readIvrBody, voiceErrorResponse } from '@/lib/voice/http';

// Phone line (IVR) webhook for feature phones. A telephony adapter posts each call event here with
// the shared secret in `X-IVR-Secret` and plays back the returned actions (see lib/voice/ivr.js).
//
// Body: multipart/form-data or JSON with
//   callId, from (caller number), event (start | digits | recording | timeout | hangup),
//   digits, and for recordings `audio` (file) or `audioBase64` + `mimeType`.

function authorised(request) {
  const secret = process.env.IVR_WEBHOOK_SECRET;
  const given = request.headers.get('x-ivr-secret') || '';
  if (!secret) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request) {
  if (!process.env.IVR_WEBHOOK_SECRET) return jsonError('Phone line is not configured (IVR_WEBHOOK_SECRET)', 503);
  if (!authorised(request)) return jsonError('Unauthorised', 401);
  try {
    const event = await readIvrBody(request);
    return NextResponse.json({ actions: await handleIvrEvent(event) });
  } catch (err) {
    if (err.status === 413) return jsonError(err.message, 413);
    return voiceErrorResponse(err, 'IVR webhook error');
  }
}
