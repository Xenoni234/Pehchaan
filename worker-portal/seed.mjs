import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing URL or Service Key");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function seed() {
  const accounts = [
    { email: 'pehchaan.worker.a+test@example.com', password: 'Password123!', role: 'WORKER', name: 'Worker A' },
    { email: 'pehchaan.worker.b+test@example.com', password: 'Password123!', role: 'WORKER', name: 'Worker B' },
    { email: 'pehchaan.contractor.a+test@example.com', password: 'Password123!', role: 'CONTRACTOR', companyName: 'Contractor A Corp' },
    { email: 'pehchaan.contractor.b+test@example.com', password: 'Password123!', role: 'CONTRACTOR', companyName: 'Contractor B Corp' }
  ];

  for (const acc of accounts) {
    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: acc.email,
      password: acc.password,
      email_confirm: true,
      // app_metadata (not user_metadata) — users cannot edit it, and both apps route on it.
      app_metadata: { role: acc.role }
    });

    if (authError) {
      console.error(`Auth error for ${acc.email}:`, authError.message);
      continue;
    }

    const userId = authData.user.id;
    console.log(`Created Auth User: ${acc.email} [${userId}]`);

    // 2. Insert into users table
    const phone = String(Math.floor(6000000000 + Math.random() * 3999999999));
    const { error: userError } = await supabase.from('users').insert({
      id: userId,
      role: acc.role,
      name: acc.name || acc.companyName,
      email: acc.email,
      phone
    });

    if (userError) {
      console.error(`User insert error for ${userId}:`, userError.message);
      continue;
    }

    // 3. Insert into specific profile table
    if (acc.role === 'WORKER') {
      const { error: workerError } = await supabase.from('workers').insert({
        user_id: userId,
        pehchaan_id: 'PEH-MH-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        verification_status: 'VERIFIED',
        name: acc.name,
        dob: '1990-01-01',
        gender: 'MALE',
        phone,
        email: acc.email,
        address: 'Test Address',
        city: 'Mumbai',
        state: 'Maharashtra',
        postal: '400001'
      });
      if (workerError) console.error(`Worker insert error:`, workerError.message);
    } else {
      const { error: contractorError } = await supabase.from('contractors').insert({
        user_id: userId,
        company_name: acc.companyName
      });
      if (contractorError) console.error(`Contractor insert error:`, contractorError.message);
    }
    
    console.log(`Successfully seeded profile for ${acc.email}`);
  }
}

seed().catch(console.error);
