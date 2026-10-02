import { createClient } from '@supabase/supabase-js';


const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_URL = 'http://localhost:8080/api/v1';

async function getToken(email) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: 'Password123!',
  });
  if (error) throw error;
  return data.session.access_token;
}

async function run() {
  console.log("Starting Live E2E Matrix...");
  
  const contractorAToken = await getToken('pehchaan.contractor.a+test@example.com');
  const contractorBToken = await getToken('pehchaan.contractor.b+test@example.com');
  const workerAToken = await getToken('pehchaan.worker.a+test@example.com');
  
  console.log("✅ Authenticated users");

  // 2. Contractor A creates Worksite
  let res = await fetch(`${BASE_URL}/contractors/me/worksites`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${contractorAToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Worksite A', city: 'Mumbai', state: 'MH' })
  });
  if (!res.ok) throw new Error("Failed to create Worksite A: " + res.status + " " + await res.text());
  const worksiteA = await res.json();
  console.log("✅ Contractor A created Worksite A");

  // 3. Contractor A creates Job
  res = await fetch(`${BASE_URL}/contractors/me/jobs`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${contractorAToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ worksiteId: worksiteA.id, title: 'Mason', employmentType: 'DAILY', wageType: 'DAILY', wageAmount: 500 })
  });
  if (!res.ok) throw new Error("Failed to create Job A: " + await res.text());
  const jobA = await res.json();
  console.log("✅ Contractor A created Job A");

  // 4. Contractor B tries to access Worksite A
  res = await fetch(`${BASE_URL}/contractors/me/worksites/${worksiteA.id}`, {
    headers: { 'Authorization': `Bearer ${contractorBToken}` }
  });
  if (res.status === 404 || res.status === 403 || res.status === 401) {
    console.log(`✅ Contractor B correctly blocked from Worksite A (Status: ${res.status})`);
  } else {
    throw new Error(`SECURITY FAIL: Contractor B accessed Worksite A! Status: ${res.status}`);
  }

  // 5. Worker A gets their profile
  res = await fetch(`${BASE_URL}/workers/me`, {
    headers: { 'Authorization': `Bearer ${workerAToken}` }
  });
  if (!res.ok) throw new Error("Failed to get Worker A profile: " + await res.text());
  console.log("✅ Worker A profile retrieved");
  
  console.log("ALL LIVE E2E TESTS PASSED!");
}

run().catch(console.error);
