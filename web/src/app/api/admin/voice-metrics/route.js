import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';

// The voice pilot targets from the Round 1 submission, measured on live data (last 30 days).
const DAYS = 30;

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export async function GET() {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;
  try {
    const since = new Date(Date.now() - DAYS * 86400000);
    const [days, stats, complaints, byLanguage, consents, calls] = await Promise.all([
      prisma.attendance.groupBy({ by: ['markedVia'], where: { attendanceDate: { gte: since } }, _count: { _all: true } }),
      prisma.voiceInteraction.findMany({ where: { intent: 'save-stats', createdAt: { gte: since } }, select: { userId: true, record: true, createdAt: true } }),
      prisma.wageComplaint.findMany({ where: { createdAt: { gte: since } }, select: { pendingDays: true } }),
      prisma.voiceInteraction.groupBy({ by: ['language'], where: { createdAt: { gte: since }, intent: { not: 'save-stats' } }, _count: { _all: true } }),
      prisma.voiceConsent.count({ where: { createdAt: { gte: since } } }),
      prisma.voiceCall.count({ where: { createdAt: { gte: since } } }),
    ]);

    // 1. Share of working days logged by voice (by a contractor or by the worker).
    const totalDays = days.reduce((n, d) => n + d._count._all, 0);
    const voiceDays = days.filter((d) => d.markedVia === 'VOICE' || d.markedVia === 'VOICE_SELF').reduce((n, d) => n + d._count._all, 0);

    // 2. Contractor time on attendance per day: sum of attendance saves per contractor per day.
    const perDay = new Map();
    for (const s of stats) {
      if (s.record?.flow !== 'attendance') continue;
      const key = `${s.userId}:${s.createdAt.toISOString().slice(0, 10)}`;
      perDay.set(key, (perDay.get(key) || 0) + Number(s.record.durationMs || 0));
    }
    const minutesPerDay = median([...perDay.values()].map((ms) => ms / 60000));

    // 3. Voice entries saved on the first or second try (at most one failed try before the save).
    const firstOrSecond = stats.filter((s) => Number(s.record?.retries ?? 0) <= 1).length;

    // 4. How overdue a wage was when the worker complained.
    const lags = complaints.map((c) => c.pendingDays).filter((d) => d != null);

    return NextResponse.json({
      periodDays: DAYS,
      targets: [
        { key: 'voiceDays', label: 'Working days logged by voice', value: totalDays ? Math.round((voiceDays / totalDays) * 100) : null, unit: '%', target: '≥ 80%', met: totalDays ? voiceDays / totalDays >= 0.8 : null, detail: `${voiceDays} of ${totalDays} days` },
        { key: 'contractorTime', label: 'Contractor time on attendance per day', value: minutesPerDay == null ? null : Math.round(minutesPerDay * 10) / 10, unit: 'min', target: '< 2 min', met: minutesPerDay == null ? null : minutesPerDay < 2, detail: `${perDay.size} contractor-day(s) measured` },
        { key: 'firstTry', label: 'Voice entries saved on the 1st or 2nd try', value: stats.length ? Math.round((firstOrSecond / stats.length) * 100) : null, unit: '%', target: '≥ 85%', met: stats.length ? firstOrSecond / stats.length >= 0.85 : null, detail: `${firstOrSecond} of ${stats.length} saves` },
        { key: 'complaintLag', label: 'Median days a wage was overdue when complained', value: median(lags), unit: 'days', target: 'tracked from day 1', met: null, detail: `${complaints.length} complaint(s) filed by voice` },
      ],
      usage: {
        interactions: byLanguage.reduce((n, l) => n + l._count._all, 0),
        byLanguage: Object.fromEntries(byLanguage.map((l) => [l.language || 'unknown', l._count._all])),
        consents,
        phoneCalls: calls,
      },
    });
  } catch (err) {
    console.error('Voice metrics error:', err);
    return jsonError('Could not load voice metrics', 500);
  }
}
