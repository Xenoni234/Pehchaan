import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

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
  const workerAToken = await getToken('pehchaan.worker.a+test@example.com');
  const formData = new FormData();
  formData.append('documentType', 'IDENTITY_PROOF');
  
  const fileBuffer = fs.readFileSync('package.json');
  // Blob doesn't have a name property, File does, which fetch uses for the filename in Content-Disposition
  formData.append('file', new Blob([fileBuffer], { type: 'application/pdf' }), 'id.pdf');
  
  const res = await fetch(`${BASE_URL}/workers/me/documents`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${workerAToken}` },
    body: formData
  });
  console.log(res.status, await res.text());
}
run();
