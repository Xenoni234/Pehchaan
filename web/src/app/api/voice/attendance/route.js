import { NextResponse } from 'next/server';
import { parseBody, requireUser } from '@/lib/dal';
import { voiceAttendanceSchema } from '@/lib/validation';
import { markAttendance } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// A contractor's spoken attendance sheet (site, date, head count, wage, names), after the
// read-back and "haan".
export async function POST(request) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, voiceAttendanceSchema);
  if (bodyError) return bodyError;
  try {
    const result = await markAttendance({ user, ...data, language: data.lang, clientRef: data.clientRef ?? null });
    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (err) {
    return voiceErrorResponse(err, 'Voice attendance error');
  }
}
