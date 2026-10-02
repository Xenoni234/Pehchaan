import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  console.log("--- Worksites ---");
  const { data: worksites } = await supabase.from('worksites').select('*').order('created_at', { ascending: false }).limit(2);
  console.log(worksites);
  
  console.log("--- Jobs ---");
  const { data: jobs } = await supabase.from('jobs').select('*').order('created_at', { ascending: false }).limit(2);
  console.log(jobs);
  
  console.log("--- Employments ---");
  const { data: employments } = await supabase.from('employments').select('*').order('created_at', { ascending: false }).limit(3);
  console.log(employments);

  console.log("--- Documents ---");
  const { data: docs } = await supabase.from('documents').select('*').order('uploaded_at', { ascending: false }).limit(2);
  console.log(docs);
  
  console.log("--- Scheme Applications ---");
  const { data: apps } = await supabase.from('worker_scheme_applications').select('*').order('applied_at', { ascending: false }).limit(2);
  console.log(apps);
}

run();
