import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, requireUser } from '@/lib/dal';
import { startOfTodayInIndia, todayInIndia } from '@/lib/dates';
import { attendanceWage, employmentWage } from '@/lib/wages';

// Dashboard summary for the signed-in worker.
export async function GET() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;

  try {
    const worker = user.worker;
    if (!worker) return jsonError('Worker profile not found', 404);
    const today = todayInIndia();

    const [completedBookings, employments, unpaidAttendance, wageRecords] = await Promise.all([
      prisma.booking.findMany({ where: { workerId: user.id, status: 'COMPLETED' }, select: { rate: true, completedAt: true } }),
      prisma.employment.findMany({
        where: { workerId: worker.id, employmentStatus: 'ACTIVE', worksite: { status: 'ACTIVE' } },
        include: {
          worksite: true,
          contractor: { include: { user: true } },
          attendance: { where: { attendanceDate: today } },
        },
      }),
      prisma.attendance.findMany({
        where: { employment: { workerId: worker.id }, wageRecordId: null, status: 'PRESENT' },
        include: { employment: { include: { worksite: true } } },
      }),
      prisma.wageRecord.findMany({
        where: { employment: { workerId: worker.id } },
        include: { employment: { include: { worksite: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const startOfToday = startOfTodayInIndia();
    const bookingTotal = completedBookings.reduce((s, b) => s + num(b.rate), 0);
    const bookingToday = completedBookings.filter((b) => b.completedAt >= startOfToday).reduce((s, b) => s + num(b.rate), 0);
    const unpaidWages = unpaidAttendance.reduce((s, a) => s + attendanceWage(a), 0);
    const pendingPayouts = wageRecords.filter((w) => ['PENDING', 'PROCESSING'].includes(w.paymentStatus)).reduce((s, w) => s + num(w.netAmount), 0);
    const paidWages = wageRecords.filter((w) => w.paymentStatus === 'PAID').reduce((s, w) => s + num(w.netAmount), 0);

    return NextResponse.json({
      worker: {
        name: user.name || worker.name,
        phone: user.phone,
        pehchaanId: worker.pehchaanId,
        verificationStatus: worker.verificationStatus,
        rejectionReason: worker.rejectionReason,
        category: worker.category,
        dailyRate: num(worker.dailyRate),
        isOnline: worker.isOnline,
        ratingAvg: worker.ratingAvg,
        ratingCount: worker.ratingCount,
      },
      earnings: { bookingToday, bookingTotal },
      siteEarnings: { unpaidDays: unpaidAttendance.length, unpaidWages, pendingPayouts, paidWages },
      payouts: wageRecords.map((w) => ({
        id: w.id,
        amount: num(w.netAmount),
        status: w.paymentStatus,
        siteName: w.employment.worksite.name,
        createdAt: w.createdAt,
      })),
      sites: employments.map((e) => ({
        employmentId: e.id,
        siteId: e.worksite.id,
        name: e.worksite.name,
        location: [e.worksite.city, e.worksite.state].filter(Boolean).join(', '),
        latitude: e.worksite.latitude,
        longitude: e.worksite.longitude,
        dailyWage: employmentWage(e),
        roleTitle: e.roleTitle,
        contractorName: e.contractor.companyName,
        contractorPhone: e.contractor.user?.phone,
        markedToday: e.attendance.length > 0,
      })),
    });
  } catch (err) {
    console.error('Worker dashboard error:', err);
    return jsonError('Failed to fetch worker data', 500);
  }
}
