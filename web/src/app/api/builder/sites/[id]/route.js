import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { siteUpdateSchema } from '@/lib/validation';
import { todayInIndia } from '@/lib/dates';

// Update progress, or mark the site completed (which completes its contract and ends assignments).
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, siteUpdateSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const site = await prisma.worksite.findUnique({ where: { id } });
    if (!site || site.builderId !== user.id) return jsonError('Site not found', 404);

    const completing = data.status === 'COMPLETED' && site.status !== 'COMPLETED';
    await prisma.$transaction([
      prisma.worksite.update({ where: { id }, data: { ...data, ...(completing ? { progressPercent: 100 } : {}) } }),
      ...(completing
        ? [
            prisma.contractRequest.updateMany({ where: { worksiteId: id, status: 'ACCEPTED' }, data: { status: 'COMPLETED' } }),
            // Same convention as the worker portal's "end employment".
            prisma.employment.updateMany({
              where: { worksiteId: id, employmentStatus: 'ACTIVE' },
              data: { employmentStatus: 'COMPLETED', endDate: todayInIndia() },
            }),
          ]
        : []),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Update site error:', err);
    return jsonError('Failed to update site', 500);
  }
}
