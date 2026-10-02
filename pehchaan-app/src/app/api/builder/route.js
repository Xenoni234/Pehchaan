import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';

// Dashboard data for the signed-in builder: their sites, contractors to hire, and contract requests.
export async function GET() {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;

  try {
    const [sites, contractors, contracts] = await Promise.all([
      prisma.site.findMany({
        where: { builderId: user.id },
        include: { contractor: true, _count: { select: { assignments: { where: { active: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contractorProfile.findMany({
        where: { user: { isActive: true } },
        include: { sites: { include: { _count: { select: { assignments: { where: { active: true } } } } } } },
        orderBy: { ratingAvg: 'desc' },
      }),
      prisma.contractRequest.findMany({
        where: { builderId: user.id },
        include: { site: true, contractor: true, review: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      companyName: user.builderProfile?.companyName || user.name,
      sites: sites.map((s) => ({
        id: s.id,
        name: s.name,
        location: s.location,
        status: s.status,
        dailyWage: s.dailyWage,
        progressPercent: s.progressPercent,
        contractorName: s.contractor?.companyName || null,
        workersCount: s._count.assignments,
      })),
      contractors: contractors.map((c) => ({
        id: c.id,
        userId: c.userId,
        companyName: c.companyName,
        ratingAvg: c.ratingAvg,
        ratingCount: c.ratingCount,
        activeSites: c.sites.filter((s) => s.status === 'ACTIVE').length,
        workersCount: c.sites.reduce((sum, s) => sum + s._count.assignments, 0),
      })),
      contracts: contracts.map((c) => ({
        id: c.id,
        status: c.status,
        siteName: c.site.name,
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
