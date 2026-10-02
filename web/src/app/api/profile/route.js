import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { jsonError, num, parseBody, publicUser, requireUser } from '@/lib/dal';
import { profileSchema } from '@/lib/validation';

function profileResponse(user) {
  return {
    ...publicUser(user),
    worker: user.worker && {
      pehchaanId: user.worker.pehchaanId,
      verificationStatus: user.worker.verificationStatus,
      category: user.worker.category,
      dailyRate: num(user.worker.dailyRate),
    },
    companyName: user.contractor?.companyName || user.builder?.companyName || null,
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
    if (user.role === 'WORKER') {
      // The worker portal reads name/address from the workers table, so keep both in step.
      const workerData = {};
      if (data.name !== undefined) workerData.name = data.name;
      if (data.address !== undefined) workerData.address = data.address;
      if (data.dailyRate !== undefined) workerData.dailyRate = data.dailyRate;
      if (data.category !== undefined) workerData.category = data.category;
      if (Object.keys(workerData).length) userData.worker = { update: workerData };
    }
    if (data.companyName !== undefined) {
      if (user.role === 'CONTRACTOR') userData.contractor = { update: { companyName: data.companyName } };
      if (user.role === 'BUILDER') userData.builder = { update: { companyName: data.companyName } };
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: userData,
      include: { worker: true, contractor: true, builder: true },
    });
    return NextResponse.json(profileResponse(updated));
  } catch (err) {
    console.error('Profile update error:', err);
    return jsonError('Failed to update profile', 500);
  }
}
