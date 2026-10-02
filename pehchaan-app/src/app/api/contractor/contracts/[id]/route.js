import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { contractActionSchema } from '@/lib/validation';

// Contractor accepts or rejects a builder's hire request.
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, contractActionSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const contract = await prisma.contractRequest.findUnique({ where: { id }, include: { site: true } });
    if (!contract || contract.contractorId !== user.contractorProfile.id) return jsonError('Contract not found', 404);
    if (contract.status !== 'PENDING') return jsonError(`This request is already ${contract.status.toLowerCase()}`, 409);

    if (data.action === 'REJECT') {
      await prisma.contractRequest.update({ where: { id }, data: { status: 'REJECTED' } });
      return NextResponse.json({ status: 'REJECTED' });
    }

    if (contract.site.contractorId && contract.site.contractorId !== contract.contractorId) {
      return jsonError('This site already has a contractor', 409);
    }

    await prisma.$transaction([
      prisma.contractRequest.update({ where: { id }, data: { status: 'ACCEPTED' } }),
      prisma.site.update({ where: { id: contract.siteId }, data: { contractorId: contract.contractorId } }),
      // Other pending requests for the same site are no longer needed.
      prisma.contractRequest.updateMany({
        where: { siteId: contract.siteId, status: 'PENDING', id: { not: id } },
        data: { status: 'REJECTED' },
      }),
    ]);
    return NextResponse.json({ status: 'ACCEPTED' });
  } catch (err) {
    console.error('Contract action error:', err);
    return jsonError('Failed to update contract', 500);
  }
}
