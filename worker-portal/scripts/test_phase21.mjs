import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_URL = 'http://localhost:8080/api/v1';
let testCount = 0;

async function getToken(email) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: 'Password123!',
  });
  if (error) throw error;
  return data.session.access_token;
}

async function doTest({ description, method, endpoint, token, actor, expected, body = null, customValidator = null }) {
  testCount++;
  console.log(`\nTEST ${testCount}`);
  console.log(`Description: ${description}`);
  console.log(`Method:      ${method}`);
  console.log(`Endpoint:    ${endpoint}`);
  console.log(`Actor:       ${actor}`);
  console.log(`Expected:    ${expected}`);

  const options = { method };
  if (token) {
    options.headers = { 'Authorization': `Bearer ${token}` };
  }
  
  if (body) {
    options.headers = { ...options.headers, 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    let actual = res.status;
    let text = "";
    
    try {
      text = await res.text();
    } catch(e) {}
    
    console.log(`Actual:      ${actual}`);
    
    let pass = (actual === expected || (Array.isArray(expected) && expected.includes(actual)));
    
    if (pass && customValidator) {
       try {
           const json = text ? JSON.parse(text) : null;
           pass = await customValidator(json, res);
           if (!pass) console.log(`Custom Validator: FAILED`);
       } catch (e) {
           console.log(`Custom Validator Error: ${e.message}`);
           pass = false;
       }
    }
    
    console.log(`PASS/FAIL:   ${pass ? 'PASS' : 'FAIL'}`);
    if (!pass && text) {
      console.log(`Response body: ${text}`);
    }
    return { res, text: text, pass };
  } catch (err) {
    console.log(`Actual:      ERROR (${err.message})`);
    console.log(`PASS/FAIL:   FAIL`);
    return { pass: false, error: err };
  }
}

async function run() {
  console.log("Starting Phase 21 Live E2E Matrix...");
  
  const workerAEmail = 'pehchaan.worker.a+test@example.com';
  const contractorAEmail = 'pehchaan.contractor.a+test@example.com';
  const contractorBEmail = 'pehchaan.contractor.b+test@example.com';

  const workerAToken = await getToken(workerAEmail);
  const contractorAToken = await getToken(contractorAEmail);
  const contractorBToken = await getToken(contractorBEmail);

  console.log("✅ Authenticated actors");

  // Setup Contractor A Worksite & Job
  const wRes = await doTest({
    description: "Contractor A creates Worksite",
    method: "POST", endpoint: "/contractors/me/worksites", actor: "Contractor A", expected: [200, 201], token: contractorAToken,
    body: { name: 'Worksite Phase21', city: 'Mumbai', state: 'MH' }
  });
  const worksiteA = JSON.parse(wRes.text);

  const jRes = await doTest({
    description: "Contractor A creates Job",
    method: "POST", endpoint: "/contractors/me/jobs", actor: "Contractor A", expected: 200, token: contractorAToken,
    body: { worksiteId: worksiteA.id, title: 'Phase21 Job', employmentType: 'DAILY', wageType: 'DAILY', wageAmount: 500 }
  });
  const jobA = JSON.parse(jRes.text);
  
  const workerAProfileRes = await doTest({
    description: "Worker A accesses own profile",
    method: "GET", endpoint: "/workers/me", actor: "Worker A", expected: 200, token: workerAToken
  });
  const workerAProfile = JSON.parse(workerAProfileRes.text);

  // Contractor A assigns Worker A
  const aRes = await doTest({
    description: "Contractor A assigns Worker A",
    method: "POST", endpoint: `/contractors/me/jobs/${jobA.id}/workers`, actor: "Contractor A", expected: 201, token: contractorAToken,
    body: { workerId: workerAProfile.id, startDate: '2026-10-01', wage: 500 }
  });
  const assignment = JSON.parse(aRes.text);
  const employmentId = assignment.employmentId;

  // Test 1: Contractor A -> Employment A -> Worker A -> 200
  const workerARes = await doTest({
    description: "Contractor A -> Employment A -> Worker A -> 200",
    method: "GET", endpoint: `/contractors/me/workforce/${employmentId}/worker`, actor: "Contractor A", expected: 200, token: contractorAToken,
    customValidator: (json) => {
      // Privacy check + verify fields
      const hasCorrectFields = json.workerId === workerAProfile.id &&
             json.name !== undefined &&
             json.pehchaanId !== undefined &&
             json.phone !== undefined &&
             json.gender !== undefined &&
             json.city !== undefined &&
             json.state !== undefined;
      
      const hasSensitiveFields = json.dob !== undefined ||
               json.email !== undefined ||
               json.address !== undefined ||
               json.postal !== undefined ||
               json.userId !== undefined ||
               json.documents !== undefined ||
               json.skills !== undefined ||
               json.schemes !== undefined;
               
      if (!hasCorrectFields) console.log("Missing required fields or wrong worker ID");
      if (hasSensitiveFields) console.log("Exposing sensitive fields");
      return hasCorrectFields && !hasSensitiveFields;
    }
  });

  console.log(`Relationship Integrity Check: Returned workerId ${JSON.parse(workerARes.text).workerId} matches Assignment workerId ${workerAProfile.id}`);

  // Test 2: Contractor B -> Employment A -> 404
  await doTest({
    description: "Contractor B -> Employment A -> 404",
    method: "GET", endpoint: `/contractors/me/workforce/${employmentId}/worker`, actor: "Contractor B", expected: 404, token: contractorBToken
  });

  // Test 3: Contractor A -> nonexistent employment -> 404
  await doTest({
    description: "Contractor A -> nonexistent employment -> 404",
    method: "GET", endpoint: `/contractors/me/workforce/00000000-0000-0000-0000-000000000000/worker`, actor: "Contractor A", expected: 404, token: contractorAToken
  });

  // Test 4: Worker A -> Contractor endpoint -> 403
  await doTest({
    description: "Worker A -> Contractor endpoint -> 403",
    method: "GET", endpoint: `/contractors/me/workforce/${employmentId}/worker`, actor: "Worker A", expected: 403, token: workerAToken
  });

  // Test 5: Unauthenticated -> endpoint -> 401
  await doTest({
    description: "Unauthenticated -> endpoint -> 401",
    method: "GET", endpoint: `/contractors/me/workforce/${employmentId}/worker`, actor: "Anonymous", expected: 401, token: null
  });

  const adminEmail = 'pehchaan.admin@example.com';
  let adminToken = null;
  try {
    adminToken = await getToken(adminEmail);
  } catch (e) {
    console.log("Could not get admin token, trying other means or skipping...");
  }
  
  if (adminToken) {
    // Admin role doesn't have contractor access because the endpoint requires hasRole('CONTRACTOR')
    await doTest({
      description: "Admin -> contractor endpoint -> 403",
      method: "GET", endpoint: `/contractors/me/workforce/${employmentId}/worker`, actor: "Admin", expected: 403, token: adminToken
    });
  }

  console.log("\n==========================================");
  console.log("PHASE 21 E2E MATRIX COMPLETE");
  console.log("==========================================");
}

run().catch(console.error);
