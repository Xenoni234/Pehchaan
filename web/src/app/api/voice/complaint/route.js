import { NextResponse } from 'next/server';
import { jsonError, num, parseBody, requireUser } from '@/lib/dal';
import { voiceComplaintSchema } from '@/lib/validation';
import { fileComplaint } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// A worker's spoken wage complaint becomes a ticket with a reference number.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  if (!user.worker) return jsonError('Worker profile not found', 404);
  const { data, error: bodyError } = await parseBody(request, voiceComplaintSchema);
  if (bodyError) return bodyError;
  try {
    const { complaint, duplicate } = await fileComplaint({
      worker: user.worker,
      userId: user.id,
      employmentId: data.employmentId ?? null,
      amount: data.amount ?? null,
      pendingDays: data.pendingDays ?? null,
      transcript: data.transcript,
      language: data.lang,
      clientRef: data.clientRef ?? null,
    });
    return NextResponse.json(
      { reference: complaint.reference, status: complaint.status, amount: num(complaint.amount), pendingDays: complaint.pendingDays, duplicate },
      { status: duplicate ? 200 : 201 }
    );
  } catch (err) {
    return voiceErrorResponse(err, 'Voice complaint error');
  }
}
