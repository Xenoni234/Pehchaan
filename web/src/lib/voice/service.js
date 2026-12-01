import 'server-only';
import crypto from 'node:crypto';
import prisma from '@/lib/prisma';
import { num } from '@/lib/dal';
import { notify } from '@/lib/notify';
import { todayInIndia } from '@/lib/dates';
import { attendanceWage, employmentWage } from '@/lib/wages';
import { newPehchaanId } from '@/lib/pehchaanId';

// The voice flows' actions, shared by the web voice assistant (/api/voice/*) and the phone line
// (/api/voice/ivr). Every action that changes a record also stores what was said and what was
// saved from it (voice_interactions); audio is never stored.

export const CONSENT_VERSION = 'v1-2026-11';

export class VoiceActionError extends Error {
  constructor(message, status = 400, code = 'invalid') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const DAY = 86400000;
const isoDay = (d) => d.toISOString().slice(0, 10);

/** A YYYY-MM-DD the speaker said, as a DATE value; must be today or up to 31 days back. */
export function attendanceDay(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd))) throw new VoiceActionError('Invalid date', 400, 'bad_date');
  const day = new Date(`${ymd}T00:00:00.000Z`);
  const today = todayInIndia();
  if (Number.isNaN(day.getTime()) || day > today) throw new VoiceActionError('Attendance cannot be for a future day', 400, 'future_date');
  if (today - day > 31 * DAY) throw new VoiceActionError('Attendance can only be marked for the last 31 days', 400, 'old_date');
  return day;
}

export async function logInteraction({ userId = null, phone = null, channel = 'WEB', language = null, intent, transcript = null, record = null }, tx = prisma) {
  try {
    await tx.voiceInteraction.create({ data: { userId, phone, channel, language, intent, transcript, record } });
  } catch (err) {
    console.error('Voice interaction log failed:', err); // never fails the action itself
  }
}

export async function recordConsent({ userId = null, phone = null, language, channel }) {
  return prisma.voiceConsent.create({ data: { userId, phone, language, channel, consentVersion: CONSENT_VERSION } });
}

// ---- What the flows need to understand speech ------------------------------------------------

/** Sites and site workers (contractor) or own assignments (worker), for matching spoken names. */
export async function voiceContext(user) {
  if (user.role === 'CONTRACTOR' && user.contractor) {
    const sites = await prisma.worksite.findMany({
      where: { contractorId: user.contractor.id, status: 'ACTIVE' },
      include: {
        employments: {
          where: { employmentStatus: 'ACTIVE' },
          include: { worker: { select: { id: true, name: true, pehchaanId: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
    return {
      role: 'CONTRACTOR',
      name: user.name,
      sites: sites.map((s) => ({
        id: s.id,
        name: s.name,
        dailyWage: num(s.dailyWage),
        workers: s.employments.map((e) => ({
          id: e.id, // employment id: what attendance is marked against
          workerId: e.worker.id,
          name: e.worker.name,
          pehchaanId: e.worker.pehchaanId,
          dailyWage: employmentWage({ ...e, worksite: s }),
        })),
      })),
    };
  }
  if (user.role === 'WORKER' && user.worker) {
    const employments = await prisma.employment.findMany({
      where: { workerId: user.worker.id, employmentStatus: { in: ['ACTIVE', 'COMPLETED'] } },
      include: { worksite: true, contractor: true },
      orderBy: [{ employmentStatus: 'asc' }, { startDate: 'desc' }],
    });
    return {
      role: 'WORKER',
      name: user.worker.name,
      pehchaanId: user.worker.pehchaanId,
      employments: employments.map((e) => ({
        id: e.id,
        siteName: e.worksite.name,
        contractorName: e.contractor.companyName,
        label: `${e.worksite.name} · ${e.contractor.companyName}`,
        active: e.employmentStatus === 'ACTIVE',
      })),
    };
  }
  return { role: user.role, name: user.name };
}

// ---- Enrolment -------------------------------------------------------------------------------

/**
 * Creates a worker from a spoken enrolment and issues their Pehchaan ID (verification by an admin
 * still follows). With `worksiteId`, also assigns them to that site (enrolled during attendance).
 */
export async function enrolWorker({ enrolledBy, contractorId = null, name, trade, pastSites = [], phone = null, worksiteId = null, dailyWage = null, language, transcript, clientRef = null, channel = 'VOICE' }) {
  if (clientRef) {
    const existing = await prisma.worker.findFirst({ where: { clientRef }, include: { employments: true } });
    if (existing) return { worker: existing, employmentId: existing.employments[0]?.id ?? null, duplicate: true };
  }
  if (phone) {
    const taken = await prisma.worker.findUnique({ where: { phone } });
    if (taken) throw new VoiceActionError(`This phone number already has a Pehchaan ID (${taken.pehchaanId || 'pending'})`, 409, 'phone_taken');
  }
  let site = null;
  if (worksiteId) {
    site = await prisma.worksite.findUnique({ where: { id: worksiteId } });
    if (!site || site.contractorId !== contractorId) throw new VoiceActionError('Site not found', 404, 'no_site');
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const worker = await tx.worker.create({
          data: {
            name,
            category: trade,
            phone,
            pastSites: pastSites.length ? pastSites.join(', ') : null,
            pehchaanId: newPehchaanId(site?.state || 'Maharashtra'),
            verificationStatus: 'PENDING',
            dailyRate: dailyWage ?? num(site?.dailyWage) ?? 500,
            state: site?.state ?? null,
            city: site?.city ?? null,
            enrolledBy,
            enrolmentChannel: channel,
            clientRef,
          },
        });
        let employmentId = null;
        if (site) {
          const employment = await tx.employment.create({
            data: {
              workerId: worker.id,
              contractorId,
              worksiteId: site.id,
              roleTitle: trade,
              startDate: todayInIndia(),
              employmentStatus: 'ACTIVE',
              verificationStatus: 'VERIFIED', // assigned by the contractor themselves
              wage: dailyWage ?? null,
            },
          });
          employmentId = employment.id;
        }
        await logInteraction(
          { userId: enrolledBy, channel: channel === 'PHONE' ? 'PHONE' : 'WEB', language, intent: 'register', transcript, record: { workerId: worker.id, pehchaanId: worker.pehchaanId, name, trade, pastSites, phone, worksiteId } },
          tx
        );
        return { worker, employmentId, duplicate: false };
      });
    } catch (err) {
      if (err.code !== 'P2002') throw err;
      const target = String(err.meta?.target || '');
      if (target.includes('phone')) throw new VoiceActionError('This phone number already has a Pehchaan ID', 409, 'phone_taken');
      if (target.includes('client_ref')) return enrolWorker({ enrolledBy, contractorId, name, trade, pastSites, phone, worksiteId, dailyWage, language, transcript, clientRef, channel });
      // Pehchaan ID collision: try another.
    }
  }
  throw new VoiceActionError('Could not issue a Pehchaan ID, please retry', 500, 'id_collision');
}

// ---- Attendance -------------------------------------------------------------------------------

/**
 * Marks the named workers present at a site for a day, at the wage the contractor said, and logs
 * the sheet (head count, wage, names). Re-marking a day already marked keeps the earlier entry.
 */
export async function markAttendance({ user, worksiteId, date, workerCount, dailyWage, employmentIds, language, transcript, clientRef = null }) {
  const contractor = user.contractor;
  if (!contractor) throw new VoiceActionError('Contractor profile not found', 404, 'no_contractor');
  if (clientRef) {
    const existing = await prisma.voiceAttendanceLog.findUnique({ where: { clientRef } });
    if (existing) return { logId: existing.id, marked: existing.employmentIds.length, alreadyMarked: 0, duplicate: true };
  }
  const day = attendanceDay(date);
  const site = await prisma.worksite.findUnique({ where: { id: worksiteId } });
  if (!site || site.contractorId !== contractor.id) throw new VoiceActionError('Site not found', 404, 'no_site');

  const ids = [...new Set(employmentIds)];
  const employments = await prisma.employment.findMany({
    where: { id: { in: ids }, worksiteId, contractorId: contractor.id, employmentStatus: 'ACTIVE' },
  });
  if (employments.length !== ids.length) throw new VoiceActionError('Some workers are not assigned to this site', 400, 'not_on_site');

  return prisma.$transaction(async (tx) => {
    const existing = await tx.attendance.findMany({ where: { employmentId: { in: ids }, attendanceDate: day } });
    const already = new Set(existing.map((a) => a.employmentId));
    const now = new Date();
    const toCreate = ids.filter((id) => !already.has(id));
    if (toCreate.length) {
      await tx.attendance.createMany({
        data: toCreate.map((employmentId) => ({
          employmentId,
          attendanceDate: day,
          status: 'PRESENT',
          dailyWage,
          markedVia: 'VOICE',
          approvedBy: user.id,
          approvedAt: now,
        })),
        skipDuplicates: true,
      });
    }
    const log = await tx.voiceAttendanceLog.create({
      data: {
        contractorId: contractor.id,
        worksiteId,
        attendanceDate: day,
        workerCount,
        dailyWage,
        employmentIds: ids,
        transcript,
        language,
        clientRef,
        createdBy: user.id,
      },
    });
    await logInteraction(
      { userId: user.id, language, intent: 'attendance', transcript, record: { logId: log.id, worksiteId, date: isoDay(day), workerCount, dailyWage, employmentIds: ids } },
      tx
    );
    return { logId: log.id, marked: toCreate.length, alreadyMarked: already.size, duplicate: false };
  });
}

// ---- A worker's own day of work ---------------------------------------------------------------

/**
 * A worker says they worked at one of their sites on a day. It is recorded as PRESENT but not
 * approved (marked_via VOICE_SELF): the contractor confirms it in Attendance, like a GPS check-in.
 * Saving the same day twice is harmless; the day is stored once.
 */
export async function logOwnWorkday({ user, employmentId, date, language, transcript }) {
  const worker = user.worker;
  if (!worker) throw new VoiceActionError('Worker profile not found', 404, 'no_worker');
  const day = attendanceDay(date);
  const employment = await prisma.employment.findUnique({ where: { id: employmentId }, include: { worksite: true, contractor: true } });
  if (!employment || employment.workerId !== worker.id) throw new VoiceActionError('That site is not one of yours', 400, 'not_your_site');
  if (employment.employmentStatus !== 'ACTIVE') throw new VoiceActionError('You are no longer working at that site', 400, 'not_active');

  const existing = await prisma.attendance.findUnique({ where: { employmentId_attendanceDate: { employmentId, attendanceDate: day } } });
  if (existing) {
    return { attendanceId: existing.id, alreadyMarked: true, approved: !!existing.approvedAt, site: employment.worksite.name };
  }
  let created;
  try {
    created = await prisma.attendance.create({
      data: { employmentId, attendanceDate: day, status: 'PRESENT', markedVia: 'VOICE_SELF' },
    });
  } catch (err) {
    if (err.code !== 'P2002') throw err; // saved twice at once (offline sync): already there
    const again = await prisma.attendance.findUnique({ where: { employmentId_attendanceDate: { employmentId, attendanceDate: day } } });
    return { attendanceId: again?.id, alreadyMarked: true, approved: !!again?.approvedAt, site: employment.worksite.name };
  }
  await logInteraction({
    userId: user.id,
    language,
    intent: 'workday',
    transcript,
    record: { attendanceId: created.id, employmentId, date: isoDay(day) },
  });
  if (employment.contractor?.userId) {
    await notify(employment.contractor.userId, {
      type: 'ATTENDANCE',
      title: 'Work day to approve',
      message: `${worker.name} says they worked at ${employment.worksite.name} on ${isoDay(day)}. Approve it in Attendance.`,
      priority: 'NORMAL',
      actionUrl: '/contractor/attendance',
    });
  }
  return { attendanceId: created.id, alreadyMarked: false, approved: false, site: employment.worksite.name };
}

// ---- Wage complaints --------------------------------------------------------------------------

/** Short, easy-to-read-aloud reference: "PC-482913". */
function newReference() {
  return `PC-${crypto.randomInt(100000, 1000000)}`;
}

export async function fileComplaint({ worker, userId = null, phone = null, employmentId = null, amount = null, pendingDays = null, transcript, language, channel = 'WEB', clientRef = null }) {
  if (clientRef) {
    const existing = await prisma.wageComplaint.findUnique({ where: { clientRef } });
    if (existing) return { complaint: existing, duplicate: true };
  }
  let employment = null;
  if (employmentId) {
    employment = await prisma.employment.findUnique({ where: { id: employmentId }, include: { contractor: true, worksite: true } });
    if (!employment || employment.workerId !== worker.id) throw new VoiceActionError('That site is not one of yours', 400, 'not_your_site');
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const complaint = await prisma.$transaction(async (tx) => {
        const created = await tx.wageComplaint.create({
          data: {
            reference: newReference(),
            workerId: worker.id,
            employmentId: employment?.id ?? null,
            contractorId: employment?.contractorId ?? null,
            amount,
            pendingDays,
            transcript,
            language,
            channel,
            clientRef,
          },
        });
        await logInteraction(
          { userId, phone, channel, language, intent: 'complaint', transcript, record: { complaintId: created.id, reference: created.reference, employmentId: created.employmentId, amount, pendingDays } },
          tx
        );
        return created;
      });
      // Tell the contractor; best-effort.
      if (employment?.contractor?.userId) {
        const what = [amount ? `₹${Number(amount).toLocaleString('en-IN')}` : null, pendingDays ? `${pendingDays} days` : null].filter(Boolean).join(', ');
        await notify(employment.contractor.userId, {
          type: 'WAGE_COMPLAINT',
          title: `Wage complaint ${complaint.reference}`,
          message: `${worker.name} reports unpaid wages at ${employment.worksite.name}${what ? ` (${what})` : ''}. Please resolve within 48 hours.`,
          priority: 'URGENT',
          actionUrl: '/contractor/wages',
        });
      }
      if (worker.userId) {
        await notify(worker.userId, {
          type: 'WAGE_COMPLAINT',
          title: `Complaint ${complaint.reference} registered`,
          message: 'Your wage complaint is registered. We will update you within 48 hours.',
          priority: 'HIGH',
        });
      }
      return { complaint, duplicate: false };
    } catch (err) {
      if (err.code !== 'P2002') throw err;
      if (String(err.meta?.target || '').includes('client_ref')) {
        return { complaint: await prisma.wageComplaint.findUnique({ where: { clientRef } }), duplicate: true };
      }
    }
  }
  throw new VoiceActionError('Could not register the complaint, please retry', 500, 'ref_collision');
}

// ---- My record and schemes --------------------------------------------------------------------

export async function workerRecord(worker) {
  const today = todayInIndia();
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const yearAgo = new Date(today.getTime() - 365 * DAY);
  const [attendance, wageRecords, complaints, current] = await Promise.all([
    prisma.attendance.findMany({
      where: { employment: { workerId: worker.id }, status: 'PRESENT', attendanceDate: { gte: yearAgo } },
      include: { employment: { include: { worksite: true } } },
    }),
    prisma.wageRecord.findMany({ where: { employment: { workerId: worker.id } } }),
    prisma.wageComplaint.findMany({ where: { workerId: worker.id, status: { in: ['OPEN', 'IN_REVIEW'] } }, orderBy: { createdAt: 'desc' } }),
    prisma.employment.findFirst({
      where: { workerId: worker.id, employmentStatus: 'ACTIVE' },
      include: { worksite: true, contractor: true },
      orderBy: { startDate: 'desc' },
    }),
  ]);
  const thisMonth = attendance.filter((a) => a.attendanceDate >= monthStart);
  const unpaid = attendance.filter((a) => !a.wageRecordId);
  const paid = wageRecords.filter((w) => w.paymentStatus === 'PAID').reduce((s, w) => s + num(w.netAmount), 0);
  const pendingPayouts = wageRecords.filter((w) => ['PENDING', 'PROCESSING'].includes(w.paymentStatus)).reduce((s, w) => s + num(w.netAmount), 0);
  const unpaidWages = unpaid.reduce((s, a) => s + attendanceWage(a), 0);
  return {
    name: worker.name,
    pehchaanId: worker.pehchaanId,
    verificationStatus: worker.verificationStatus,
    trade: worker.category,
    daysThisMonth: thisMonth.length,
    earnedThisMonth: thisMonth.reduce((s, a) => s + attendanceWage(a), 0),
    daysLast12Months: attendance.length,
    paidTotal: paid,
    pendingTotal: unpaidWages + pendingPayouts,
    currentSite: current ? { name: current.worksite.name, contractorName: current.contractor.companyName } : null,
    openComplaints: complaints.map((c) => ({ reference: c.reference, amount: num(c.amount), createdAt: c.createdAt })),
  };
}

// BOCW registration needs 90 days of building work in the last 12 months.
export const BOCW_REQUIRED_DAYS = 90;

export async function schemeInfo(worker) {
  const yearAgo = new Date(todayInIndia().getTime() - 365 * DAY);
  const days = await prisma.attendance.count({
    where: { employment: { workerId: worker.id }, status: 'PRESENT', attendanceDate: { gte: yearAgo } },
  });
  return {
    bocw: {
      name: 'BOCW welfare board registration',
      daysWorked: days,
      requiredDays: BOCW_REQUIRED_DAYS,
      remainingDays: Math.max(0, BOCW_REQUIRED_DAYS - days),
      eligible: days >= BOCW_REQUIRED_DAYS,
      details: 'Building workers aged 18–60 with 90 days of work in the last 12 months can register with the state construction welfare board for education, maternity, accident and pension benefits.',
    },
    pmsby: {
      name: 'Pradhan Mantri Suraksha Bima Yojana',
      premium: 20,
      cover: 200000,
      details: 'Accident insurance for ages 18–70 with a bank account: ₹20 a year, ₹2 lakh on accidental death or full disability, ₹1 lakh on partial disability. Enrol at your bank.',
    },
    ayushman: {
      name: 'Ayushman Bharat (PM-JAY)',
      cover: 500000,
      details: 'Free hospital treatment up to ₹5 lakh a year per family at empanelled hospitals. Check eligibility with your Aadhaar or ration card at a hospital help desk or Common Service Centre.',
    },
  };
}
