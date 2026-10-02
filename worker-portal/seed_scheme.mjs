import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
// For inserting, we might need service_role if RLS blocks anon. Or we can just use the backend to do it. Wait, no backend endpoint for creating schemes exists.
// Let's use service_role key to bypass RLS.
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

async function run() {
    const { data, error } = await supabaseAdmin.from('government_schemes').insert([
        {
            name: 'Test Scheme',
            status: 'ACTIVE',
            short_description: 'Test',
            category: 'INSURANCE'
        }
    ]).select();
    if (error) {
        console.error("Failed to create scheme:", error);
        return;
    }
    console.log("Created scheme:", data[0].id);
}
run();
