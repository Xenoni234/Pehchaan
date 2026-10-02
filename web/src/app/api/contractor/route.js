import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, requireUser } from '@/lib/dal';

// Web dashboard for contractors: builder hire requests plus a summary of their sites.
// Day-to-day site management (jobs, workforce, attendance, wages) lives in the worker portal.
export async function GET() {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;

  try {
    const contractor = user.contractor;
    if (!contractor) return jsonError('Contractor profile not found', 404);

    const [contracts, sites, pendingWages] = await Promise.all([
      prisma.contractRequest.findMany({
        where: { contractorId: contractor.id },
        include: { worksite: true, builder: { include: { builder: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.worksite.findMany({
        where: { contractorId: contractor.id },
        include: {
          builder: { include: { builder: true } },
          _count: { select: { employments: { where: { employmentStatus: 'ACTIVE' } } } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.wageRecord.count({ where: { employment: { contractorId: contractor.id }, paymentStatus: 'PENDING' } }),
    ]);

    return NextResponse.json({
      contractor: { companyName: contractor.companyName, ratingAvg: contractor.ratingAvg, ratingCount: contractor.ratingCount },
      pendingWages,
      sites: sites.map((s) => ({
        id: s.id,
        name: s.name,
        location: [s.city, s.state].filter(Boolean).join(', '),
        status: s.status,
        dailyWage: num(s.dailyWage),
        progressPercent: s.progressPercent,
        builderName: s.builder?.builder?.companyName || s.builder?.name || null,
        workersCount: s._count.employments,
      })),
      contracts: contracts.map((c) => ({
        id: c.id,
        status: c.status,
        message: c.message,
        siteName: c.worksite.name,
        siteLocation: [c.worksite.city, c.worksite.state].filter(Boolean).join(', '),
        builderName: c.builder.builder?.companyName || c.builder.name,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    console.error('Contractor dashboard error:', err);
    return jsonError('Failed to fetch contractor data', 500);
  }
}
