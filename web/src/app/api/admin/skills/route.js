import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, requireUser } from '@/lib/dal';

// Skills workers added in the portal, waiting for verification.
export async function GET() {
  const { error } = await requireUser(['ADMIN']);
  if (error) return error;
  try {
    const skills = await prisma.workerSkill.findMany({
      where: { verificationStatus: 'PENDING' },
      include: { skill: true, worker: true },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(
      skills.map((s) => ({
        id: s.id,
        skillName: s.skill.name,
        proficiencyLevel: s.proficiencyLevel,
        workerName: s.worker.name,
        pehchaanId: s.worker.pehchaanId,
        category: s.worker.category,
        requestedAt: s.createdAt,
      }))
    );
  } catch (err) {
    console.error('Admin skills error:', err);
    return jsonError('Failed to load skills', 500);
  }
}
