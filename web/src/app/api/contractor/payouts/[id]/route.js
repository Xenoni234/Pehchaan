import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';

// Mark a worker's wage payout as paid.
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;

  try {
    const { id } = await params;
    const payout = await prisma.payout.findUnique({ where: { id } });
    if (!payout || payout.payerId !== user.id) return jsonError('Payout not found', 404);
    if (payout.status === 'PAID') return jsonError('Payout is already paid', 409);

    await prisma.$transaction([
      prisma.payout.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } }),
      prisma.siteAttendance.updateMany({ where: { payoutId: id }, data: { paid: true } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Payout update error:', err);
    return jsonError('Failed to update payout', 500);
  }
}
