import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';
import { todayInIndia } from '@/lib/dates';

// Dashboard data for the signed-in contractor: sites, workers, today's attendance, contracts, payouts.
export async function GET() {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;

  try {
    const contractor = user.contractorProfile;
    const today = todayInIndia();

    const [sites, contracts, payouts] = await Promise.all([
      prisma.site.findMany({
        where: { contractorId: contractor.id },
        include: {
          builder: { include: { builderProfile: true } },
          assignments: { where: { active: true }, include: { worker: { include: { user: true } } } },
          attendances: { where: { date: today } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contractRequest.findMany({
        where: { contractorId: contractor.id },
        include: { site: true, builder: { include: { builderProfile: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payout.findMany({
        where: { payerId: user.id, type: 'SITE_WAGE' },
        include: { payee: { include: { workerProfile: true } }, site: true, attendances: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      contractor: {
        companyName: contractor.companyName,
        ratingAvg: contractor.ratingAvg,
        ratingCount: contractor.ratingCount,
      },
      sites: sites.map((site) => {
        const assignedIds = new Set(site.assignments.map((a) => a.workerId));
        const presentIds = new Set(site.attendances.map((a) => a.workerId).filter((id) => assignedIds.has(id)));
        return {
          id: site.id,
          name: site.name,
          location: site.location,
          latitude: site.latitude,
          longitude: site.longitude,
          status: site.status,
          dailyWage: site.dailyWage,
          progressPercent: site.progressPercent,
          builderName: site.builder.builderProfile?.companyName || site.builder.name,
          attendance: { present: presentIds.size, total: site.assignments.length },
          workers: site.assignments.map((a) => ({
            workerProfileId: a.worker.id,
            name: a.worker.user.name,
            phone: a.worker.user.phone,
            pehchaanId: a.worker.pehchaanId,
            category: a.worker.category,
            presentToday: presentIds.has(a.worker.id),
          })),
        };
      }),
      contracts: contracts.map((c) => ({
        id: c.id,
        status: c.status,
        message: c.message,
        siteName: c.site.name,
        siteLocation: c.site.location,
        builderName: c.builder.builderProfile?.companyName || c.builder.name,
        createdAt: c.createdAt,
      })),
      payouts: payouts.map((p) => ({
        id: p.id,
        amount: p.amount,
        status: p.status,
        days: p.attendances.length,
        siteName: p.site?.name,
        workerName: p.payee.name,
        pehchaanId: p.payee.workerProfile?.pehchaanId,
        createdAt: p.createdAt,
        paidAt: p.paidAt,
      })),
    });
  } catch (err) {
    console.error('Contractor dashboard error:', err);
    return jsonError('Failed to fetch contractor data', 500);
  }
}
