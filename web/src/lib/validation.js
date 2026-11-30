import { z } from 'zod';
import { CATEGORIES, SIGNUP_ROLES } from './constants';

export const phoneSchema = z
  .string({ error: 'Phone number is required' })
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+91|91)(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'));

const passwordSchema = z.string().min(8, 'Password must be at least 8 characters').max(72);

const emailSchema = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

export const signupSchema = z
  .object({
    role: z.enum(SIGNUP_ROLES, { error: 'Choose a valid role' }),
    name: z.string().trim().min(2, 'Name is required').max(80),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    aadhaar: z.string().optional(),
    category: z.enum(CATEGORIES).optional(),
    dailyRate: z.coerce.number().optional(),
    companyName: z.string().trim().max(120).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.role === 'WORKER') {
      const aadhaar = (d.aadhaar || '').replace(/\s/g, '');
      if (!/^\d{12}$/.test(aadhaar)) {
        ctx.addIssue({ code: 'custom', path: ['aadhaar'], message: 'Aadhaar must be 12 digits' });
      }
      if (!d.category) {
        ctx.addIssue({ code: 'custom', path: ['category'], message: 'Choose your work category' });
      }
      if (!d.dailyRate || d.dailyRate < 100 || d.dailyRate > 10000) {
        ctx.addIssue({ code: 'custom', path: ['dailyRate'], message: 'Daily rate must be between ₹100 and ₹10,000' });
      }
    }
    if ((d.role === 'CONTRACTOR' || d.role === 'BUILDER') && !d.companyName) {
      ctx.addIssue({ code: 'custom', path: ['companyName'], message: 'Company name is required' });
    }
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

const latSchema = z.number().min(-90).max(90);
const lngSchema = z.number().min(-180).max(180);

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().max(300).optional(),
  latitude: latSchema.nullable().optional(),
  longitude: lngSchema.nullable().optional(),
  dailyRate: z.number().min(100).max(10000).optional(),
  category: z.enum(CATEGORIES).optional(),
  companyName: z.string().trim().min(2).max(120).optional(),
});

const uuid = z.uuid('Invalid id');

export const createBookingSchema = z.object({
  workerUserId: uuid,
});

export const bookingActionSchema = z
  .object({
    action: z.enum(['ACCEPT', 'DECLINE', 'START', 'COMPLETE', 'CANCEL', 'PAY']),
    paymentMethod: z.enum(['CASH', 'UPI']).optional(),
  })
  .refine((d) => d.action !== 'PAY' || d.paymentMethod, { message: 'Choose how you paid' });

export const locationSchema = z.object({
  latitude: latSchema,
  longitude: lngSchema,
});

export const reviewSchema = z
  .object({
    bookingId: uuid.optional(),
    contractId: uuid.optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  })
  .refine((d) => Boolean(d.bookingId) !== Boolean(d.contractId), {
    message: 'Provide exactly one of bookingId or contractId',
  });

export const attendanceSchema = z.object({
  employmentId: uuid,
  latitude: latSchema,
  longitude: lngSchema,
});

export const contractRequestSchema = z.object({
  contractorId: uuid,
  siteId: uuid,
  message: z.string().trim().max(300).optional(),
});

export const contractActionSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
});

export const createSiteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2).max(100).default('Maharashtra'),
  latitude: latSchema,
  longitude: lngSchema,
  dailyWage: z.number().min(100).max(10000),
});

export const siteUpdateSchema = z.object({
  progressPercent: z.number().int().min(0).max(100).optional(),
  status: z.enum(['ACTIVE', 'COMPLETED']).optional(),
});

export const verificationSchema = z
  .object({
    action: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().trim().max(300).optional(),
  })
  .refine((d) => d.action === 'APPROVE' || (d.reason && d.reason.length >= 3), {
    message: 'A reason is required when rejecting',
  });
