import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';
import { schemeInfo } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// Scheme help: BOCW day count towards the 90 days, plus PMSBY and Ayushman Bharat.
export async function GET() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  if (!user.worker) return jsonError('Worker profile not found', 404);
  try {
    return NextResponse.json(await schemeInfo(user.worker));
  } catch (err) {
    return voiceErrorResponse(err, 'Voice schemes error');
  }
}
