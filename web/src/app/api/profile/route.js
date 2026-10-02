import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, parseBody, publicUser, requireUser } from '@/lib/dal';
import { profileSchema } from '@/lib/validation';

function profileResponse(user) {
  return {
    ...publicUser(user),
    worker: user.workerProfile && {
      pehchaanId: user.workerProfile.pehchaanId,
      verificationStatus: user.workerProfile.verificationStatus,
      category: user.workerProfile.category,
      dailyRate: user.workerProfile.dailyRate,
    },
    companyName: user.contractorProfile?.companyName || user.builderProfile?.companyName || null,
  };
}

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  return NextResponse.json(profileResponse(user));
}

export async function PATCH(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, profileSchema);
  if (bodyError) return bodyError;

  try {
    const userData = {};
    for (const key of ['name', 'address', 'latitude', 'longitude']) {
      if (data[key] !== undefined) userData[key] = data[key];
    }
    if (user.role === 'WORKER' && (data.dailyRate !== undefined || data.category !== undefined)) {
      userData.workerProfile = { update: { dailyRate: data.dailyRate, category: data.category } };
    }
    if (data.companyName !== undefined) {
      if (user.role === 'CONTRACTOR') userData.contractorProfile = { update: { companyName: data.companyName } };
      if (user.role === 'BUILDER') userData.builderProfile = { update: { companyName: data.companyName } };
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: userData,
      include: { workerProfile: true, contractorProfile: true, builderProfile: true },
    });
    return NextResponse.json(profileResponse(updated));
  } catch (err) {
    console.error('Profile update error:', err);
    return jsonError('Failed to update profile', 500);
  }
}
