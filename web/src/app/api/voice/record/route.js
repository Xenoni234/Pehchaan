import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';
import { workerRecord } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// "Mera record dikhao": days worked, earnings, pending wages, current site, open complaints.
export async function GET() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  if (!user.worker) return jsonError('Worker profile not found', 404);
  try {
    return NextResponse.json(await workerRecord(user.worker));
  } catch (err) {
    return voiceErrorResponse(err, 'Voice record error');
  }
}
