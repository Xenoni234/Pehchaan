import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { verificationSchema } from '@/lib/validation';
import { notify } from '@/lib/notify';
import { newPehchaanId } from '@/lib/pehchaanId';

export async function PATCH(request, { params }) {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, verificationSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const worker = await prisma.worker.findUnique({ where: { id } });
    if (!worker) return jsonError('Worker not found', 404);

    if (data.action === 'REJECT') {
      await prisma.worker.update({
        where: { id },
        data: { verificationStatus: 'REJECTED', rejectionReason: data.reason, isOnline: false },
      });
      if (worker.userId) {
        await notify(worker.userId, {
          type: 'VERIFICATION',
          title: 'Verification unsuccessful',
          message: `Your Pehchaan verification was rejected: ${data.reason}`,
          priority: 'URGENT',
        });
      }
      return NextResponse.json({ verificationStatus: 'REJECTED' });
    }

    if (worker.verificationStatus === 'VERIFIED') return jsonError('Worker is already verified', 409);

    // Retry on the (unlikely) chance of an ID collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const updated = await prisma.worker.update({
          where: { id },
          data: {
            verificationStatus: 'VERIFIED',
            pehchaanId: worker.pehchaanId || newPehchaanId(worker.state),
            verifiedAt: new Date(),
            rejectionReason: null,
          },
        });
        if (worker.userId) {
          await notify(worker.userId, {
            type: 'VERIFICATION',
            title: 'You are verified! 🎉',
            message: `Your Pehchaan ID is ${updated.pehchaanId}. You can now go online and take jobs.`,
            priority: 'HIGH',
          });
        }
        return NextResponse.json({ verificationStatus: 'VERIFIED', pehchaanId: updated.pehchaanId });
      } catch (err) {
        if (err.code !== 'P2002') throw err;
      }
    }
    return jsonError('Could not generate a unique Pehchaan ID, please retry', 500);
  } catch (err) {
    console.error('Verification error:', err);
    return jsonError('Failed to update verification', 500);
  }
}
