import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, requireUser } from '@/lib/dal';
import { maskAadhaar } from '@/lib/aadhaar';

const STATUSES = ['PENDING', 'VERIFIED', 'REJECTED'];

// ?status=PENDING|VERIFIED|REJECTED (default PENDING)
export async function GET(request) {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;

  try {
    const param = new URL(request.url).searchParams.get('status');
    const status = STATUSES.includes(param) ? param : 'PENDING';

    const [workers, counts] = await Promise.all([
      prisma.worker.findMany({
        where: { verificationStatus: status },
        include: { user: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.worker.groupBy({ by: ['verificationStatus'], _count: true }),
    ]);

    return NextResponse.json({
      counts: Object.fromEntries(STATUSES.map((s) => [s, counts.find((c) => c.verificationStatus === s)?._count || 0])),
      workers: workers.map((w) => ({
        id: w.id,
        name: w.user?.name || w.name,
        phone: w.user?.phone || w.phone,
        category: w.category,
        dailyRate: num(w.dailyRate),
        aadhaar: maskAadhaar(w.aadhaarLast4),
        pehchaanId: w.pehchaanId,
        verificationStatus: w.verificationStatus,
        rejectionReason: w.rejectionReason,
        registeredAt: w.createdAt,
        verifiedAt: w.verifiedAt,
      })),
    });
  } catch (err) {
    console.error('Admin workers error:', err);
    return jsonError('Failed to fetch workers', 500);
  }
}
