import { NextResponse } from 'next/server';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { voiceEnrolSchema } from '@/lib/validation';
import { enrolWorker } from '@/lib/voice/service';
import { voiceErrorResponse } from '@/lib/voice/http';

// A contractor enrols a worker by voice (name, trade, past sites, phone), after the read-back and
// "haan". Issues the Pehchaan ID straight away; admin verification follows as for any worker.
export async function POST(request) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  if (!user.contractor) return jsonError('Contractor profile not found', 404);
  const { data, error: bodyError } = await parseBody(request, voiceEnrolSchema);
  if (bodyError) return bodyError;
  try {
    const { worker, employmentId, duplicate } = await enrolWorker({
      enrolledBy: user.id,
      contractorId: user.contractor.id,
      name: data.name,
      trade: data.trade,
      pastSites: data.pastSites,
      phone: data.phone ?? null,
      worksiteId: data.worksiteId ?? null,
      dailyWage: data.dailyWage ?? null,
      language: data.lang,
      transcript: data.transcript,
      clientRef: data.clientRef ?? null,
    });
    return NextResponse.json(
      { workerId: worker.id, pehchaanId: worker.pehchaanId, name: worker.name, employmentId, duplicate },
      { status: duplicate ? 200 : 201 }
    );
  } catch (err) {
    return voiceErrorResponse(err, 'Voice enrolment error');
  }
}
