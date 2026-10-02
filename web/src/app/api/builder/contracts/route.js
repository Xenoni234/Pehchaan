import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { contractRequestSchema } from '@/lib/validation';
import { notify } from '@/lib/notify';

// Builder sends a hire request to a contractor for one of their sites.
export async function POST(request) {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, contractRequestSchema);
  if (bodyError) return bodyError;

  try {
    const [site, contractor] = await Promise.all([
      prisma.worksite.findUnique({ where: { id: data.siteId } }),
      prisma.contractor.findUnique({ where: { id: data.contractorId } }),
    ]);
    if (!site || site.builderId !== user.id) return jsonError('Site not found', 404);
    if (!contractor) return jsonError('Contractor not found', 404);
    if (site.status !== 'ACTIVE') return jsonError('This site is completed', 409);
    if (site.contractorId) return jsonError('This site already has a contractor', 409);

    const pending = await prisma.contractRequest.findFirst({
      where: { worksiteId: site.id, contractorId: contractor.id, status: 'PENDING' },
    });
    if (pending) return jsonError('A request to this contractor for this site is already pending', 409);

    const contract = await prisma.contractRequest.create({
      data: { builderId: user.id, contractorId: contractor.id, worksiteId: site.id, message: data.message || null },
    });
    if (contractor.userId) {
      await notify(contractor.userId, {
        type: 'CONTRACT',
        title: 'New hire request',
        message: `${user.builder?.companyName || user.name} wants to hire you for ${site.name}. Respond on the Pehchaan web dashboard.`,
        priority: 'HIGH',
      });
    }
    return NextResponse.json({ id: contract.id }, { status: 201 });
  } catch (err) {
    console.error('Contract request error:', err);
    return jsonError('Failed to send request', 500);
  }
}
