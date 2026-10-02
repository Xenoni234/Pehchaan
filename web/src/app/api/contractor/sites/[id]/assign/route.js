import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { assignWorkerSchema } from '@/lib/validation';

async function loadOwnSite(user, params) {
  const { id } = await params;
  const site = await prisma.site.findUnique({ where: { id } });
  if (!site || site.contractorId !== user.contractorProfile.id) return null;
  return site;
}

// Assign a verified worker to this site by Pehchaan ID.
export async function POST(request, { params }) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, assignWorkerSchema);
  if (bodyError) return bodyError;

  try {
    const site = await loadOwnSite(user, params);
    if (!site) return jsonError('Site not found', 404);
    if (site.status !== 'ACTIVE') return jsonError('This site is completed', 409);

    const worker = await prisma.workerProfile.findUnique({ where: { pehchaanId: data.pehchaanId }, include: { user: true } });
    if (!worker || worker.verificationStatus !== 'VERIFIED') {
      return jsonError('No verified worker with that Pehchaan ID', 404);
    }

    await prisma.siteAssignment.upsert({
      where: { siteId_workerId: { siteId: site.id, workerId: worker.id } },
      create: { siteId: site.id, workerId: worker.id },
      update: { active: true },
    });
    return NextResponse.json({ assigned: worker.user.name }, { status: 201 });
  } catch (err) {
    console.error('Assign worker error:', err);
    return jsonError('Failed to assign worker', 500);
  }
}

export async function DELETE(request, { params }) {
  const { user, error } = await requireUser(['CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, z.object({ workerProfileId: z.string().min(1) }));
  if (bodyError) return bodyError;

  try {
    const site = await loadOwnSite(user, params);
    if (!site) return jsonError('Site not found', 404);

    const { count } = await prisma.siteAssignment.updateMany({
      where: { siteId: site.id, workerId: data.workerProfileId },
      data: { active: false },
    });
    if (count === 0) return jsonError('Worker is not assigned to this site', 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Unassign worker error:', err);
    return jsonError('Failed to remove worker', 500);
  }
}
