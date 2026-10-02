import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { siteUpdateSchema } from '@/lib/validation';

// Update progress, or mark the site completed (which also completes its accepted contract).
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, siteUpdateSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const site = await prisma.site.findUnique({ where: { id } });
    if (!site || site.builderId !== user.id) return jsonError('Site not found', 404);

    const completing = data.status === 'COMPLETED' && site.status !== 'COMPLETED';
    await prisma.$transaction([
      prisma.site.update({
        where: { id },
        data: {
          ...data,
          ...(completing ? { progressPercent: 100 } : {}),
        },
      }),
      ...(completing
        ? [
            prisma.contractRequest.updateMany({ where: { siteId: id, status: 'ACCEPTED' }, data: { status: 'COMPLETED' } }),
            prisma.siteAssignment.updateMany({ where: { siteId: id }, data: { active: false } }),
          ]
        : []),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Update site error:', err);
    return jsonError('Failed to update site', 500);
  }
}
