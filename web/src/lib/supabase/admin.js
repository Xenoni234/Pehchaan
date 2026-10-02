import 'server-only';
import { createClient } from '@supabase/supabase-js';

let admin;

/** Service-role client: bypasses RLS and manages auth users. Server-side only. */
export function getSupabaseAdmin() {
  if (!admin) {
    admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return admin;
}
