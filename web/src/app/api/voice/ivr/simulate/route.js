import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';
import { handleIvrEvent } from '@/lib/voice/ivr';
import { overLimit, readIvrBody, voiceErrorResponse } from '@/lib/voice/http';

// In-browser phone call simulator: runs the real IVR flow as a call from the signed-in user's own
// phone number, so the feature-phone experience can be tried without a telephony provider.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  const phone = user.worker?.phone || user.phone;
  if (!phone) return jsonError('Add a phone number to your profile to try the phone line', 409);
  if (overLimit(user.id, 'stt')) return jsonError('Too many voice requests, please wait a minute', 429);
  try {
    const event = await readIvrBody(request);
    // Simulated calls are namespaced to the user so they can't touch anyone else's call state.
    if (!/^[A-Za-z0-9-]{6,60}$/.test(event.callId)) return jsonError('Invalid call id', 400);
    const actions = await handleIvrEvent({ ...event, callId: `sim-${user.id}-${event.callId}`, from: phone });
    return NextResponse.json({ actions, from: phone });
  } catch (err) {
    if (err.status === 413) return jsonError(err.message, 413);
    return voiceErrorResponse(err, 'IVR simulator error');
  }
}
