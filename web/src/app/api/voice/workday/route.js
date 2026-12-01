import { NextResponse } from 'next/server';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { voiceWorkdaySchema } from '@/lib/validation';
import { logOwnWorkday } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// A worker's spoken "I worked at this site on this day": saved for the contractor to approve.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  if (!user.worker) return jsonError('Worker profile not found', 404);
  const { data, error: bodyError } = await parseBody(request, voiceWorkdaySchema);
  if (bodyError) return bodyError;
  try {
    const result = await logOwnWorkday({
      user,
      employmentId: data.employmentId,
      date: data.date,
      language: data.lang,
      transcript: data.transcript,
    });
    return NextResponse.json(result, { status: result.alreadyMarked ? 200 : 201 });
  } catch (err) {
    return voiceErrorResponse(err, 'Voice work day error');
  }
}
