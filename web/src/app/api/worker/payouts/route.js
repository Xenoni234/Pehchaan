import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';
import { attendanceWage } from '@/lib/wages';
import { notify } from '@/lib/notify';

// Bills the contractor for every unpaid attendance day: one PENDING wage record per assignment.
// The contractor marks it paid from the worker portal's Wages screen.
export async function POST() {
  const { user, error } = await requireUser(['WORKER']);
  if (error) return error;

  try {
    const unpaid = await prisma.attendance.findMany({
      where: { employment: { workerId: user.worker?.id }, wageRecordId: null, status: 'PRESENT' },
      include: { employment: { include: { worksite: true, contractor: true } } },
      orderBy: { attendanceDate: 'asc' },
    });
    if (unpaid.length === 0) return jsonError('No unpaid attendance days to request', 409);

    const byEmployment = new Map();
    for (const a of unpaid) {
      const list = byEmployment.get(a.employmentId) || [];
      list.push(a);
      byEmployment.set(a.employmentId, list);
    }

    const created = await prisma.$transaction(async (tx) => {
      const records = [];
      for (const days of byEmployment.values()) {
        const { employment } = days[0];
        const amount = days.reduce((sum, day) => sum + attendanceWage(day), 0);
        const record = await tx.wageRecord.create({
          data: {
            employmentId: employment.id,
            periodStart: days[0].attendanceDate,
            periodEnd: days[days.length - 1].attendanceDate,
            daysWorked: days.length,
            grossAmount: amount,
            deductions: 0,
            netAmount: amount,
            paymentStatus: 'PENDING',
          },
        });
        await tx.attendance.updateMany({
          where: { id: { in: days.map((d) => d.id) }, wageRecordId: null },
          data: { wageRecordId: record.id },
        });
        records.push({ record, employment });
      }
      return records;
    });

    for (const { record, employment } of created) {
      if (employment.contractor.userId) {
        await notify(employment.contractor.userId, {
          type: 'WAGE',
          title: 'Wage payment requested',
          message: `${user.name} requested ₹${Number(record.netAmount)} for ${record.daysWorked} day(s) at ${employment.worksite.name}.`,
          priority: 'HIGH',
          actionUrl: `/contractor/wages/${record.id}`,
        });
      }
    }

    return NextResponse.json(
      { requested: created.length, total: created.reduce((s, c) => s + Number(c.record.netAmount), 0) },
      { status: 201 }
    );
  } catch (err) {
    console.error('Payout request error:', err);
    return jsonError('Failed to request payout', 500);
  }
}
