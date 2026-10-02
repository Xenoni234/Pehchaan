import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { bookingActionSchema } from '@/lib/validation';
import { checkTransition } from '@/lib/bookingStateMachine';

export async function PATCH(request, { params }) {
  const { user, error } = await requireUser(['CUSTOMER', 'WORKER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, bookingActionSchema);
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return jsonError('Booking not found', 404);

    const check = checkTransition(booking, data.action, user);
    if (check.error) return jsonError(check.error, check.status);
    const { transition } = check;

    const updated = await prisma.$transaction(async (tx) => {
      // Conditional update so two concurrent actions can't both succeed.
      const { count } = await tx.booking.updateMany({
        where: { id, status: booking.status },
        data: {
          status: transition.to,
          ...(transition.stamp ? { [transition.stamp]: new Date() } : {}),
          ...(data.action === 'CANCEL' ? { cancelledById: user.id } : {}),
        },
      });
      if (count === 0) return null;

      if (transition.to === 'COMPLETED') {
        // The customer pays the worker directly on completion; record it in the ledger.
        await tx.payout.create({
          data: {
            payeeId: booking.workerId,
            payerId: booking.customerId,
            bookingId: booking.id,
            amount: booking.rate,
            type: 'BOOKING',
            status: 'PAID',
            paidAt: new Date(),
          },
        });
      }
      return tx.booking.findUnique({ where: { id } });
    });

    if (!updated) return jsonError('This booking was just updated. Please refresh.', 409);
    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch (err) {
    console.error('Booking update error:', err);
    return jsonError('Failed to update booking', 500);
  }
}
