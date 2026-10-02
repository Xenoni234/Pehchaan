import 'server-only';
import prisma from './prisma';

/**
 * Adds an entry to the user's notification bell in the worker portal.
 * Best-effort: a failed notification never fails the action that triggered it.
 */
export async function notify(userId, { type, title, message, priority = 'NORMAL', actionUrl = null }, tx = prisma) {
  try {
    await tx.notification.create({ data: { userId, type, title, message, priority, actionUrl } });
  } catch (err) {
    console.error('Notification failed:', err);
  }
}
