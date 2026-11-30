import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { parseBody, requireUser } from '@/lib/dal';
import { locationSchema } from '@/lib/validation';

// Online workers share their position (every ~60 s from the portal) so customers see live
// distances and can follow the worker on the booking tracker.
export async function PATCH(request) {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, locationSchema);
  if (bodyError) return bodyError;

  await prisma.user.update({ where: { id: user.id }, data: { latitude: data.latitude, longitude: data.longitude } });
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
