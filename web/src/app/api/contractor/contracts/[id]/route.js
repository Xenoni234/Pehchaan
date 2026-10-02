import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { contractActionSchema } from '@/lib/validation';

// Contractor accepts or rejects a builder's hire request. Accepting makes the worksite theirs,
// so it shows up in the worker portal's Worksites screen.
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, contractActionSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const contract = await prisma.contractRequest.findUnique({ where: { id }, include: { worksite: true } });
    if (!contract || contract.contractorId !== user.contractor?.id) return jsonError('Contract not found', 404);
    if (contract.status !== 'PENDING') return jsonError(`This request is already ${contract.status.toLowerCase()}`, 409);

    if (data.action === 'REJECT') {
      await prisma.contractRequest.update({ where: { id }, data: { status: 'REJECTED' } });
      return NextResponse.json({ status: 'REJECTED' });
    }

    if (contract.worksite.contractorId && contract.worksite.contractorId !== contract.contractorId) {
      return jsonError('This site already has a contractor', 409);
    }

    await prisma.$transaction([
      prisma.contractRequest.update({ where: { id }, data: { status: 'ACCEPTED' } }),
      prisma.worksite.update({ where: { id: contract.worksiteId }, data: { contractorId: contract.contractorId } }),
      prisma.contractRequest.updateMany({
        where: { worksiteId: contract.worksiteId, status: 'PENDING', id: { not: id } },
        data: { status: 'REJECTED' },
      }),
    ]);
    return NextResponse.json({ status: 'ACCEPTED' });
  } catch (err) {
    console.error('Contract action error:', err);
    return jsonError('Failed to update contract', 500);
  }
}
