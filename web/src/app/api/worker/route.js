import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';
import { todayInIndia } from '@/lib/dates';

// Dashboard summary for the signed-in worker.
export async function GET() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;

  try {
    const profile = user.workerProfile;
    const today = todayInIndia();

    const [assignments, todayAttendance, unpaidAttendance, bookingPayouts, sitePayouts] = await Promise.all([
      prisma.siteAssignment.findMany({
        where: { workerId: profile.id, active: true, site: { status: 'ACTIVE' } },
        include: { site: { include: { contractor: { include: { user: true } } } } },
      }),
      prisma.siteAttendance.findMany({ where: { workerId: profile.id, date: today } }),
      prisma.siteAttendance.findMany({
        where: { workerId: profile.id, payoutId: null },
        include: { site: true },
      }),
      prisma.payout.findMany({ where: { payeeId: user.id, type: 'BOOKING' } }),
      prisma.payout.findMany({
        where: { payeeId: user.id, type: 'SITE_WAGE' },
        include: { site: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const startOfToday = today.getTime() - 5.5 * 60 * 60 * 1000; // IST midnight in UTC
    const bookingToday = bookingPayouts.filter((p) => p.createdAt.getTime() >= startOfToday).reduce((s, p) => s + p.amount, 0);
    const bookingTotal = bookingPayouts.reduce((s, p) => s + p.amount, 0);
    const unpaidWages = unpaidAttendance.reduce((s, a) => s + a.site.dailyWage, 0);
    const pendingPayouts = sitePayouts.filter((p) => p.status === 'REQUESTED').reduce((s, p) => s + p.amount, 0);
    const paidWages = sitePayouts.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);

    return NextResponse.json({
      worker: {
        name: user.name,
        phone: user.phone,
        pehchaanId: profile.pehchaanId,
        verificationStatus: profile.verificationStatus,
        rejectionReason: profile.rejectionReason,
        category: profile.category,
        dailyRate: profile.dailyRate,
        isOnline: profile.isOnline,
        ratingAvg: profile.ratingAvg,
        ratingCount: profile.ratingCount,
      },
      earnings: { bookingToday, bookingTotal },
      siteEarnings: { unpaidDays: unpaidAttendance.length, unpaidWages, pendingPayouts, paidWages },
      payouts: sitePayouts.map((p) => ({ id: p.id, amount: p.amount, status: p.status, siteName: p.site?.name, createdAt: p.createdAt })),
      sites: assignments.map((a) => ({
        siteId: a.site.id,
        name: a.site.name,
        location: a.site.location,
        latitude: a.site.latitude,
        longitude: a.site.longitude,
        dailyWage: a.site.dailyWage,
        contractorName: a.site.contractor?.companyName || 'Unassigned',
        contractorPhone: a.site.contractor?.user.phone,
        markedToday: todayAttendance.some((t) => t.siteId === a.site.id),
      })),
    });
  } catch (err) {
    console.error('Worker dashboard error:', err);
    return jsonError('Failed to fetch worker data', 500);
  }
}
