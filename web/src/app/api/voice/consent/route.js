import { NextResponse } from 'next/server';
import { parseBody, requireUser } from '@/lib/dal';
import { voiceConsentSchema } from '@/lib/validation';
import { CONSENT_VERSION, recordConsent } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// The person agreed (by voice or tap) to being recorded, after hearing that audio is deleted
// once processed and only the transcript and saved record are kept.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, voiceConsentSchema);
  if (bodyError) return bodyError;
  try {
    await recordConsent({ userId: user.id, language: data.lang, channel: 'WEB' });
    return NextResponse.json({ consentVersion: CONSENT_VERSION }, { status: 201 });
  } catch (err) {
    return voiceErrorResponse(err, 'Voice consent error');
  }
}
