// Who may move a booking from which status to which.
export const BOOKING_TRANSITIONS = {
  ACCEPT: { role: 'WORKER', from: ['REQUESTED'], to: 'ACCEPTED', stamp: 'acceptedAt' },
  DECLINE: { role: 'WORKER', from: ['REQUESTED'], to: 'DECLINED' },
  START: { role: 'WORKER', from: ['ACCEPTED'], to: 'IN_PROGRESS', stamp: 'startedAt' },
  COMPLETE: { role: 'WORKER', from: ['IN_PROGRESS'], to: 'COMPLETED', stamp: 'completedAt' },
  CANCEL: { role: 'CUSTOMER', from: ['REQUESTED', 'ACCEPTED'], to: 'CANCELLED' },
};

/** Returns `{ transition }` if allowed, otherwise `{ error, status }`. */
export function checkTransition(booking, action, user) {
  const transition = BOOKING_TRANSITIONS[action];
  if (!transition) return { error: 'Unknown action', status: 400 };

  const isParty =
    (transition.role === 'WORKER' && booking.workerId === user.id) ||
    (transition.role === 'CUSTOMER' && booking.customerId === user.id);
  if (user.role !== transition.role || !isParty) {
    return { error: 'You cannot perform this action on this booking', status: 403 };
  }
  if (!transition.from.includes(booking.status)) {
    return { error: `Cannot ${action.toLowerCase()} a booking that is ${booking.status.toLowerCase().replace('_', ' ')}`, status: 409 };
  }
  return { transition };
}
