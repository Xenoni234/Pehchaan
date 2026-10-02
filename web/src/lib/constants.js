export const ROLES = ['CUSTOMER', 'WORKER', 'CONTRACTOR', 'BUILDER', 'ADMIN'];

// Roles a person can choose when signing up. Admins are created via the seed script only.
export const SIGNUP_ROLES = ['CUSTOMER', 'WORKER', 'CONTRACTOR', 'BUILDER'];

export const ROLE_HOME = {
  CUSTOMER: '/customer',
  WORKER: '/worker',
  CONTRACTOR: '/contractor',
  BUILDER: '/builder',
  ADMIN: '/admin',
};

export const ROLE_LABELS = {
  CUSTOMER: 'Customer',
  WORKER: 'Worker',
  CONTRACTOR: 'Contractor',
  BUILDER: 'Builder',
  ADMIN: 'Admin',
};

export const CATEGORIES = ['Naka Worker', 'Electrician', 'Plumber', 'Carpenter', 'Mason', 'Painter'];

// A worker must be within this distance of the site to mark attendance.
export const ATTENDANCE_RADIUS_M = 300;

// Worker portal (teammate's React app) for identity, documents, schemes, worksites and wages.
export const PORTAL_URL = process.env.NEXT_PUBLIC_PORTAL_URL || 'http://localhost:5173';

// Roles whose main workspace is the worker portal.
export const PORTAL_ROLES = ['WORKER', 'CONTRACTOR'];

export const ACTIVE_BOOKING_STATUSES = ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'];

export function formatRupees(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '₹—';
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}
