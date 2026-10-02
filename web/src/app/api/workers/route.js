import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, requireUser } from '@/lib/dal';
import { haversineMeters, hasCoords } from '@/lib/geo';
import { CATEGORIES } from '@/lib/constants';

// Verified, online workers for customers to book, nearest first.
export async function GET(request) {
  const { user, error } = await requireUser(['CUSTOMER']);
  if (error) return error;

  try {
    const category = new URL(request.url).searchParams.get('category');
    const workers = await prisma.worker.findMany({
      where: {
        verificationStatus: 'VERIFIED',
        isOnline: true,
        user: { isActive: true },
        ...(CATEGORIES.includes(category) ? { category } : {}),
      },
      include: { user: true },
    });

    const result = workers
      .map((w) => ({
        userId: w.userId,
        pehchaanId: w.pehchaanId,
        name: w.user.name || w.name,
        category: w.category,
        dailyRate: num(w.dailyRate),
        ratingAvg: w.ratingAvg,
        ratingCount: w.ratingCount,
        latitude: w.user.latitude,
        longitude: w.user.longitude,
        distanceKm:
          hasCoords(user) && hasCoords(w.user)
            ? Math.round(haversineMeters(user.latitude, user.longitude, w.user.latitude, w.user.longitude) / 100) / 10
            : null,
      }))
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));

    return NextResponse.json(result);
  } catch (err) {
    console.error('Workers list error:', err);
    return jsonError('Failed to fetch workers', 500);
  }
}
