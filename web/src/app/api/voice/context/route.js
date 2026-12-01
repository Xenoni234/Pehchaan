import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/dal';
import { voiceContext } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// What the voice assistant needs up front: the caller's sites and site workers (contractor) or
// assignments (worker). The portal caches it so the buttons fallback also works offline.
export async function GET() {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  try {
    return NextResponse.json(await voiceContext(user));
  } catch (err) {
    return voiceErrorResponse(err, 'Voice context error');
  }
}
