import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { bookingActionSchema } from '@/lib/validation';
import { checkTransition } from '@/lib/bookingStateMachine';
import { notify } from '@/lib/notify';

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

    // Conditional update so two concurrent actions can't both succeed.
    const { count } = await prisma.booking.updateMany({
      where: { id, status: booking.status },
      data: {
        status: transition.to,
        ...(transition.stamp ? { [transition.stamp]: new Date() } : {}),
        ...(data.action === 'CANCEL' ? { cancelledBy: user.id } : {}),
      },
    });
    if (count === 0) return jsonError('This booking was just updated. Please refresh.', 409);

    if (data.action === 'CANCEL') {
      await notify(booking.workerId, {
        type: 'BOOKING',
        title: 'Booking cancelled',
        message: `${user.name || 'The customer'} cancelled their booking.`,
      });
    }
    return NextResponse.json({ id, status: transition.to });
  } catch (err) {
    console.error('Booking update error:', err);
    return jsonError('Failed to update booking', 500);
  }
}
