import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, requireUser } from '@/lib/dal';
import { createSiteSchema } from '@/lib/validation';

export async function POST(request) {
  const { user, error } = await requireUser(['BUILDER']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, createSiteSchema);
  if (bodyError) return bodyError;

  try {
    const site = await prisma.worksite.create({ data: { ...data, builderId: user.id, status: 'ACTIVE' } });
    return NextResponse.json({ id: site.id }, { status: 201 });
  } catch (err) {
    console.error('Create site error:', err);
    return jsonError('Failed to create site', 500);
  }
}
