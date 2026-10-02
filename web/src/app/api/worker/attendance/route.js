import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { attendanceSchema } from '@/lib/validation';
import { haversineMeters } from '@/lib/geo';
import { todayInIndia } from '@/lib/dates';
import { ATTENDANCE_RADIUS_M } from '@/lib/constants';

// GPS-verified self check-in. Writes to the same `attendance` table the worker portal shows.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, attendanceSchema);
  if (bodyError) return bodyError;

  try {
    const employment = await prisma.employment.findUnique({
      where: { id: data.employmentId },
      include: { worksite: true },
    });
    if (
      !employment ||
      employment.workerId !== user.worker?.id ||
      employment.employmentStatus !== 'ACTIVE' ||
      employment.worksite.status !== 'ACTIVE'
    ) {
      return jsonError('You are not assigned to this site', 403);
    }
    const { latitude, longitude } = employment.worksite;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return jsonError('This site has no GPS location yet. Ask your contractor to mark attendance instead.', 409);
    }

    const distance = Math.round(haversineMeters(data.latitude, data.longitude, latitude, longitude));
    if (distance > ATTENDANCE_RADIUS_M) {
      return jsonError(
        `You are ${(distance / 1000).toFixed(1)} km from the site. Move within ${ATTENDANCE_RADIUS_M} m to mark attendance.`,
        422
      );
    }

    const attendance = await prisma.attendance.create({
      data: {
        employmentId: employment.id,
        attendanceDate: todayInIndia(),
        checkIn: new Date(),
        status: 'PRESENT',
        checkInLat: data.latitude,
        checkInLng: data.longitude,
        distanceMeters: distance,
      },
    });
    return NextResponse.json({ id: attendance.id, distanceMeters: distance }, { status: 201 });
  } catch (err) {
    if (err.code === 'P2002') return jsonError('Attendance already marked for today', 409);
    console.error('Attendance error:', err);
    return jsonError('Failed to mark attendance', 500);
  }
}
