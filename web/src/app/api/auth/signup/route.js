import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { jsonError, parseBody, publicUser } from '@/lib/dal';
import { signupSchema } from '@/lib/validation';
import { hashAadhaar } from '@/lib/aadhaar';
import { loginDestinations } from '@/lib/auth-handoff';

export async function POST(request) {
  const { data, error } = await parseBody(request, signupSchema);
  if (error) return error;

  let aadhaarHash;
  let aadhaar;
  if (data.role === 'WORKER') {
    aadhaar = data.aadhaar.replace(/\s/g, '');
    aadhaarHash = hashAadhaar(aadhaar);
  }

  // Check our own tables first so we don't create an orphan auth account.
  const [phoneTaken, aadhaarTaken] = await Promise.all([
    prisma.user.findFirst({ where: { phone: data.phone } }),
    aadhaarHash ? prisma.worker.findUnique({ where: { aadhaarHash } }) : null,
  ]);
  if (phoneTaken) return jsonError('An account with this phone number already exists', 409);
  if (aadhaarTaken) return jsonError('This Aadhaar number is already registered', 409);

  const admin = getSupabaseAdmin();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
    // app_metadata can only be set server-side, so the role in the JWT can be trusted.
    app_metadata: { role: data.role },
    user_metadata: { name: data.name },
  });
  if (createError) {
    const taken = /already|registered|exists/i.test(createError.message);
    return jsonError(taken ? 'An account with this email already exists. Please log in.' : createError.message, taken ? 409 : 400);
  }
  const authUserId = created.user.id;

  try {
    await prisma.user.create({
      data: {
        id: authUserId,
        role: data.role,
        name: data.name,
        email: data.email,
        phone: data.phone,
        ...(data.role === 'WORKER' && {
          // Workers start unverified; an admin issues the Pehchaan ID after the background check.
          worker: {
            create: {
              name: data.name,
              phone: data.phone,
              email: data.email,
              aadhaarHash,
              aadhaarLast4: aadhaar.slice(-4),
              category: data.category,
              dailyRate: data.dailyRate,
              state: 'Maharashtra',
            },
          },
        }),
        ...(data.role === 'CONTRACTOR' && { contractor: { create: { companyName: data.companyName } } }),
        ...(data.role === 'BUILDER' && { builder: { create: { companyName: data.companyName } } }),
      },
    });
  } catch (err) {
    // Keep auth and the database in step.
    await admin.auth.admin.deleteUser(authUserId).catch(() => {});
    console.error('Signup error:', err);
    if (err.code === 'P2002') return jsonError('This phone number or Aadhaar is already registered', 409);
    return jsonError('Could not create your account', 500);
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });
  if (signInError) return jsonError('Account created. Please log in.', 500);

  return NextResponse.json(
    {
      user: publicUser({ ...data, id: authUserId }),
      ...loginDestinations(data.role),
    },
    { status: 201 }
  );
}
