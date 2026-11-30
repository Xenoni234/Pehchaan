export const ROLES = ['CUSTOMER', 'WORKER', 'CONTRACTOR', 'BUILDER', 'ADMIN'];

// Roles a person can choose when signing up. Admins are created via the seed script only.
export const SIGNUP_ROLES = ['CUSTOMER', 'WORKER', 'CONTRACTOR', 'BUILDER'];

// Where each role lands after login. Workers and contractors work in the Pehchaan Portal;
// /api/auth/portal signs them into it.
export const ROLE_HOME = {
  CUSTOMER: '/customer',
  WORKER: '/api/auth/portal',
  CONTRACTOR: '/api/auth/portal',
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

// What customers can book, shown as service tiles.
export const SERVICES = [
  { category: 'Electrician', icon: '💡', blurb: 'Wiring, fans, switches, repairs' },
  { category: 'Plumber', icon: '🚿', blurb: 'Leaks, taps, fittings, tanks' },
  { category: 'Carpenter', icon: '🪚', blurb: 'Furniture, doors, fixes' },
  { category: 'Painter', icon: '🎨', blurb: 'Walls, touch-ups, polish' },
  { category: 'Mason', icon: '🧱', blurb: 'Brickwork, plaster, tiling' },
  { category: 'Naka Worker', icon: '👷', blurb: 'Helpers, loading, shifting' },
];

export const SERVICE_ICON = Object.fromEntries(SERVICES.map((s) => [s.category, s.icon]));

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
