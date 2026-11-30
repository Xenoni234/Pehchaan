import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, parseBody, requireUser } from '@/lib/dal';
import { createBookingSchema } from '@/lib/validation';
import { ACTIVE_BOOKING_STATUSES } from '@/lib/constants';
import { notify } from '@/lib/notify';

const INCLUDE = { customer: true, worker: { include: { worker: true } }, review: true };

function formatBooking(b) {
  return {
    id: b.id,
    status: b.status,
    category: b.category,
    address: b.address,
    rate: num(b.rate),
    createdAt: b.createdAt,
    acceptedAt: b.acceptedAt,
    startedAt: b.startedAt,
    completedAt: b.completedAt,
    customer: { id: b.customer.id, name: b.customer.name, phone: b.customer.phone, latitude: b.customer.latitude, longitude: b.customer.longitude },
    worker: {
      id: b.worker.id,
      name: b.worker.name,
      phone: b.worker.phone,
      pehchaanId: b.worker.worker?.pehchaanId,
      latitude: b.worker.latitude,
      longitude: b.worker.longitude,
    },
    paidAt: b.paidAt,
    paymentMethod: b.paymentMethod,
    review: b.review ? { rating: b.review.rating, comment: b.review.comment } : null,
  };
}

// Bookings for the signed-in customer or worker. ?scope=active|history
export async function GET(request) {
  const { user, error } = await requireUser(['CUSTOMER', 'WORKER']);
  if (error) return error;

  try {
    const scope = new URL(request.url).searchParams.get('scope');
    const where = user.role === 'CUSTOMER' ? { customerId: user.id } : { workerId: user.id };
    if (scope === 'active') where.status = { in: ACTIVE_BOOKING_STATUSES };
    if (scope === 'history') where.status = { notIn: ACTIVE_BOOKING_STATUSES };

    const bookings = await prisma.booking.findMany({ where, include: INCLUDE, orderBy: { createdAt: 'desc' }, take: 50 });
    return NextResponse.json(bookings.map(formatBooking));
  } catch (err) {
    console.error('Bookings list error:', err);
    return jsonError('Failed to fetch bookings', 500);
  }
}

export async function POST(request) {
  const { user, error } = await requireUser(['CUSTOMER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, createBookingSchema);
  if (bodyError) return bodyError;

  if (!user.address) return jsonError('Add your address in My Profile before booking', 400);

  try {
    const worker = await prisma.worker.findUnique({ where: { userId: data.workerUserId }, include: { user: true } });
    if (!worker || worker.verificationStatus !== 'VERIFIED' || !worker.user?.isActive) {
      return jsonError('Worker not found', 404);
    }
    if (!worker.isOnline) return jsonError('This worker is offline right now', 409);

    const existing = await prisma.booking.findFirst({
      where: { customerId: user.id, workerId: worker.userId, status: { in: ACTIVE_BOOKING_STATUSES } },
    });
    if (existing) return jsonError('You already have an active booking with this worker', 409);

    // Price is taken from the worker's profile, never from the client.
    const booking = await prisma.booking.create({
      data: { customerId: user.id, workerId: worker.userId, category: worker.category, address: user.address, rate: worker.dailyRate },
      include: INCLUDE,
    });
    await notify(worker.userId, {
      type: 'BOOKING',
      title: 'New job request',
      message: `${user.name || 'A customer'} wants to book you for ${worker.category} work at ${user.address}.`,
      priority: 'HIGH',
    });
    return NextResponse.json(formatBooking(booking), { status: 201 });
  } catch (err) {
    console.error('Booking create error:', err);
    return jsonError('Failed to create booking', 500);
  }
}
