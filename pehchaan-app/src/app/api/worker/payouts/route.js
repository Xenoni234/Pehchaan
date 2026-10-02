import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';

// Requests payment for all unpaid attendance days, one payout per site (paid by that site's contractor).
export async function POST() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;

  try {
    const unpaid = await prisma.siteAttendance.findMany({
      where: { workerId: user.workerProfile.id, payoutId: null },
      include: { site: { include: { contractor: true } } },
    });
    if (unpaid.length === 0) return jsonError('No unpaid attendance days to request', 409);

    const bySite = new Map();
    for (const a of unpaid) {
      if (!a.site.contractor) continue;
      const list = bySite.get(a.siteId) || [];
      list.push(a);
      bySite.set(a.siteId, list);
    }

    const created = await prisma.$transaction(async (tx) => {
      const payouts = [];
      for (const [siteId, days] of bySite) {
        const site = days[0].site;
        const payout = await tx.payout.create({
          data: {
            payeeId: user.id,
            payerId: site.contractor.userId,
            siteId,
            amount: days.length * site.dailyWage,
            type: 'SITE_WAGE',
          },
        });
        await tx.siteAttendance.updateMany({
          where: { id: { in: days.map((d) => d.id) }, payoutId: null },
          data: { payoutId: payout.id },
        });
        payouts.push(payout);
      }
      return payouts;
    });

    return NextResponse.json({ requested: created.length, total: created.reduce((s, p) => s + p.amount, 0) }, { status: 201 });
  } catch (err) {
    console.error('Payout request error:', err);
    return jsonError('Failed to request payout', 500);
  }
}
