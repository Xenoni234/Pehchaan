import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, requireUser } from '@/lib/dal';

const ACTIVE_EMPLOYMENTS = { _count: { select: { employments: { where: { employmentStatus: 'ACTIVE' } } } } };

// Dashboard data for the signed-in builder: their sites, contractors to hire, and contract requests.
export async function GET() {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;

  try {
    const [sites, contractors, contracts] = await Promise.all([
      prisma.worksite.findMany({
        where: { builderId: user.id },
        include: { contractor: true, ...ACTIVE_EMPLOYMENTS },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contractor.findMany({
        where: { user: { isActive: true } },
        include: { worksites: { include: ACTIVE_EMPLOYMENTS } },
        orderBy: { ratingAvg: 'desc' },
      }),
      prisma.contractRequest.findMany({
        where: { builderId: user.id },
        include: { worksite: true, contractor: true, review: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      companyName: user.builder?.companyName || user.name,
      sites: sites.map((s) => ({
        id: s.id,
        name: s.name,
        location: [s.city, s.state].filter(Boolean).join(', '),
        latitude: s.latitude,
        longitude: s.longitude,
        status: s.status,
        dailyWage: num(s.dailyWage),
        progressPercent: s.progressPercent,
        contractorName: s.contractor?.companyName || null,
        workersCount: s._count.employments,
      })),
      contractors: contractors.map((c) => ({
        id: c.id,
        userId: c.userId,
        companyName: c.companyName,
        ratingAvg: c.ratingAvg,
        ratingCount: c.ratingCount,
        activeSites: c.worksites.filter((s) => s.status === 'ACTIVE').length,
        workersCount: c.worksites.reduce((sum, s) => sum + s._count.employments, 0),
      })),
      contracts: contracts.map((c) => ({
        id: c.id,
        status: c.status,
        siteName: c.worksite.name,
        contractorName: c.contractor.companyName,
        createdAt: c.createdAt,
        review: c.review ? { rating: c.review.rating } : null,
      })),
    });
  } catch (err) {
    console.error('Builder dashboard error:', err);
    return jsonError('Failed to fetch builder data', 500);
  }
}
