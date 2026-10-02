import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';

export async function PATCH(request) {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, z.object({ isOnline: z.boolean() }));
  if (bodyError) return bodyError;

  if (data.isOnline && user.workerProfile.verificationStatus !== 'VERIFIED') {
    return jsonError('You can go online once your Pehchaan ID is verified', 403);
  }

  const profile = await prisma.workerProfile.update({
    where: { userId: user.id },
    data: { isOnline: data.isOnline },
  });
  return NextResponse.json({ isOnline: profile.isOnline });
}
