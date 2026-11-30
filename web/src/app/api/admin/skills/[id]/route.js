import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { notify } from '@/lib/notify';

export async function PATCH(request, { params }) {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, z.object({ action: z.enum(['APPROVE', 'REJECT']) }));
  if (bodyError) return bodyError;

  try {
    const { id } = await params;
    const ws = await prisma.workerSkill.findUnique({ where: { id }, include: { skill: true, worker: true } });
    if (!ws) return jsonError('Skill not found', 404);
    if (ws.verificationStatus !== 'PENDING') return jsonError('This skill was already reviewed', 409);

    const approved = data.action === 'APPROVE';
    await prisma.workerSkill.update({
      where: { id },
      data: { verificationStatus: approved ? 'VERIFIED' : 'REJECTED', verifiedAt: approved ? new Date() : null },
    });
    if (ws.worker.userId) {
      await notify(ws.worker.userId, {
        type: 'SKILL',
        title: approved ? `${ws.skill.name} verified` : `${ws.skill.name} not verified`,
        message: approved
          ? `Your ${ws.skill.name} skill is now verified on your Pehchaan profile.`
          : `We couldn't verify your ${ws.skill.name} skill. Ask your contractor to vouch for it and try again.`,
        actionUrl: '/skills-&-certificates',
      });
    }
    return NextResponse.json({ verificationStatus: approved ? 'VERIFIED' : 'REJECTED' });
  } catch (err) {
    console.error('Skill review error:', err);
    return jsonError('Failed to update skill', 500);
  }
}
