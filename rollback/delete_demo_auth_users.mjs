// Deletes the Supabase Auth accounts created after the merge:
//   - every demo login (@pehchaan-demo.example.com), and
//   - any account created after the merge cut-off (signups through the merged apps).
// Run AFTER rollback_v12.sql. Dry run by default; pass --yes to delete.
//
//   node --env-file=web/.env rollback/delete_demo_auth_users.mjs          # list only
//   node --env-file=web/.env rollback/delete_demo_auth_users.mjs --yes    # delete
import { createRequire } from 'node:module';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');

const CUTOFF = new Date('2026-10-03T05:03:00+05:30');
const DEMO_DOMAIN = '@pehchaan-demo.example.com';
const apply = process.argv.includes('--yes');

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const users = [];
for (let page = 1; ; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  users.push(...data.users);
  if (data.users.length < 200) break;
}

const targets = users.filter((u) => u.email?.endsWith(DEMO_DOMAIN) || new Date(u.created_at) >= CUTOFF);
const kept = users.length - targets.length;
console.log(`${targets.length} account(s) created by the merge; ${kept} pre-merge account(s) will be kept.`);
for (const u of targets) {
  console.log(`${apply ? 'deleting' : 'would delete'}  ${u.email}`);
  if (apply) {
    const { error } = await admin.auth.admin.deleteUser(u.id);
    if (error) console.error(`  failed: ${error.message}`);
  }
}

// Pre-merge accounts got app_metadata.role during the merge; remove it so they match the backup.
for (const u of users.filter((x) => !targets.includes(x) && x.app_metadata?.role)) {
  console.log(`${apply ? 'clearing' : 'would clear'}  app_metadata.role on ${u.email}`);
  if (apply) {
    const { role: _role, ...rest } = u.app_metadata;
    await admin.auth.admin.updateUserById(u.id, { app_metadata: rest });
  }
}
if (!apply) console.log('\nDry run. Re-run with --yes to apply.');
