import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/session';
import { jsonError, parseBody, publicUser } from '@/lib/dal';
import { signupSchema } from '@/lib/validation';
import { hashAadhaar } from '@/lib/aadhaar';
import { ROLE_HOME } from '@/lib/constants';

export async function POST(request) {
  const { data, error } = await parseBody(request, signupSchema);
  if (error) return error;

  try {
    const existing = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (existing) {
      return jsonError('An account with this phone number already exists. Please log in.', 409);
    }

    const userData = {
      phone: data.phone,
      name: data.name,
      role: data.role,
      passwordHash: await bcrypt.hash(data.password, 10),
    };

    if (data.role === 'WORKER') {
      const aadhaar = data.aadhaar.replace(/\s/g, '');
      const aadhaarHash = hashAadhaar(aadhaar);
      const duplicate = await prisma.workerProfile.findUnique({ where: { aadhaarHash } });
      if (duplicate) return jsonError('This Aadhaar number is already registered', 409);

      // Workers start unverified; an admin issues their Pehchaan ID after the background check.
      userData.workerProfile = {
        create: {
          aadhaarHash,
          aadhaarLast4: aadhaar.slice(-4),
          category: data.category,
          dailyRate: data.dailyRate,
        },
      };
    } else if (data.role === 'CONTRACTOR') {
      userData.contractorProfile = { create: { companyName: data.companyName } };
    } else if (data.role === 'BUILDER') {
      userData.builderProfile = { create: { companyName: data.companyName } };
    }

    const user = await prisma.user.create({ data: userData });
    await createSession(user);

    return NextResponse.json({ user: publicUser(user), redirectTo: ROLE_HOME[user.role] }, { status: 201 });
  } catch (err) {
    console.error('Signup error:', err);
    return jsonError('Could not create your account', 500);
  }
}
