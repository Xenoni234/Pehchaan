import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { reviewSchema } from '@/lib/validation';
import { applyRating } from '@/lib/ratings';
import { notify } from '@/lib/notify';

// Public reviews for a worker or contractor: ?userId=
export async function GET(request) {
  const { error } = await requireUser();
  if (error) return error;

  const userId = new URL(request.url).searchParams.get('userId');
  if (!z.uuid().safeParse(userId).success) return jsonError('A valid userId is required', 400);

  const reviews = await prisma.review.findMany({
    where: { revieweeId: userId },
    include: { reviewer: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return NextResponse.json(
    reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, reviewerName: r.reviewer.name, createdAt: r.createdAt }))
  );
}

// Customers review workers after a completed booking; builders review contractors on their contracts.
export async function POST(request) {
  const { user, error } = await requireUser(['CUSTOMER', 'BUILDER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, reviewSchema);
  if (bodyError) return bodyError;

  try {
    let revieweeId;
    if (data.bookingId) {
      const booking = await prisma.booking.findUnique({ where: { id: data.bookingId }, include: { review: true } });
      if (!booking || booking.customerId !== user.id) return jsonError('Booking not found', 404);
      if (booking.status !== 'COMPLETED') return jsonError('You can rate a worker once the job is completed', 409);
      if (booking.review) return jsonError('You have already rated this booking', 409);
      revieweeId = booking.workerId;
    } else {
      const contract = await prisma.contractRequest.findUnique({
        where: { id: data.contractId },
        include: { review: true, contractor: true },
      });
      if (!contract || contract.builderId !== user.id) return jsonError('Contract not found', 404);
      if (!['ACCEPTED', 'COMPLETED'].includes(contract.status)) {
        return jsonError('You can rate a contractor once they accept the contract', 409);
      }
      if (contract.review) return jsonError('You have already rated this contract', 409);
      if (!contract.contractor.userId) return jsonError('This contractor has no account to rate', 409);
      revieweeId = contract.contractor.userId;
    }

    const reviewee = await prisma.user.findUnique({ where: { id: revieweeId } });
    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          reviewerId: user.id,
          revieweeId,
          rating: data.rating,
          comment: data.comment || null,
          bookingId: data.bookingId || null,
          contractId: data.contractId || null,
        },
      });
      await applyRating(tx, reviewee, data.rating);
      return created;
    });
    await notify(revieweeId, {
      type: 'REVIEW',
      title: `You received a ${data.rating}★ rating`,
      message: data.comment ? `${user.name}: “${data.comment}”` : `${user.name} rated your work.`,
    });

    return NextResponse.json({ id: review.id }, { status: 201 });
  } catch (err) {
    if (err.code === 'P2002') return jsonError('You have already submitted this review', 409);
    console.error('Review error:', err);
    return jsonError('Failed to submit review', 500);
  }
}
