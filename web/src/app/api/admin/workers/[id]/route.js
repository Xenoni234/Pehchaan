import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { verificationSchema } from '@/lib/validation';

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading

function newPehchaanId() {
  let id = 'PCH-';
  for (let i = 0; i < 6; i++) id += ID_ALPHABET[crypto.randomInt(ID_ALPHABET.length)];
  return id;
}

export async function PATCH(request, { params }) {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, verificationSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const worker = await prisma.workerProfile.findUnique({ where: { id } });
    if (!worker) return jsonError('Worker not found', 404);

    if (data.action === 'REJECT') {
      await prisma.workerProfile.update({
        where: { id },
        data: { verificationStatus: 'REJECTED', rejectionReason: data.reason, isOnline: false },
      });
      return NextResponse.json({ verificationStatus: 'REJECTED' });
    }

    if (worker.verificationStatus === 'VERIFIED') return jsonError('Worker is already verified', 409);

    // Retry on the (unlikely) chance of an ID collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const updated = await prisma.workerProfile.update({
          where: { id },
          data: {
            verificationStatus: 'VERIFIED',
            pehchaanId: worker.pehchaanId || newPehchaanId(),
            verifiedAt: new Date(),
            rejectionReason: null,
          },
        });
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
