// End-to-end smoke test for the whole platform through the gateway.
//   node --env-file=../.env web/scripts/smoke.mjs            (BASE defaults to http://localhost:3000)
// Logs in as every demo role, requests every page and API they use, checks role isolation,
// and crawls internal links on public pages. Exits non-zero on any failure.
import { createClient } from '@supabase/supabase-js';

const BASE = process.env.BASE || 'http://localhost:3000';
const PASSWORD = process.env.DEMO_PASSWORD || 'pehchaan123';
const DOMAIN = 'pehchaan-demo.example.com';
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let failures = 0;
let checks = 0;
const ok = (msg) => console.log(`  ✔ ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`  ✘ ${msg}`);
};

async function expect(label, url, { status = 200, cookie, token, method = 'GET', body } = {}) {
  checks++;
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (token) headers.authorization = `Bearer ${token}`;
  if (body) headers['content-type'] = 'application/json';
  let res;
  try {
    res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  } catch (err) {
    return fail(`${label} ${url} → network error ${err.message}`);
  }
  const want = Array.isArray(status) ? status : [status];
  if (want.includes(res.status)) ok(`${label} ${url} → ${res.status}`);
  else fail(`${label} ${url} → ${res.status} (expected ${want.join('/')}) ${(await res.text()).slice(0, 160)}`);
  return res;
}

async function webLogin(email) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  checks++;
  if (!res.ok) {
    fail(`login ${email} → ${res.status}`);
    return null;
  }
  ok(`login ${email}`);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

async function token(email) {
  const sb = createClient(SUPABASE_URL, ANON, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  checks++;
  if (error) {
    fail(`token ${email}: ${error.message}`);
    return null;
  }
  ok(`token ${email}`);
  return data.session.access_token;
}

async function crawl(paths) {
  const seen = new Set();
  for (const path of paths) {
    const html = await (await fetch(BASE + path)).text();
    for (const [, href] of html.matchAll(/href="(\/[^"#]*)"/g)) {
      if (href.startsWith('/_next') || seen.has(href)) continue;
      seen.add(href);
    }
  }
  for (const href of seen) await expect('link', href.replace(/&amp;/g, '&'), { status: [200, 307, 308] });
}

console.log(`\nPehchaan smoke test → ${BASE}\n\n[public]`);
for (const p of ['/', '/auth', '/auth?mode=signup', '/verify/PEH-MH-DEMO01', '/portal/', '/portal/login', '/portal/some/unknown/page']) await expect('page', p);
await expect('page (404)', '/this-page-does-not-exist', { status: 404 });
await expect('api no auth', '/api/profile', { status: 401 });
await expect('api no auth', '/api/v1/workers/me', { status: 401 });
await expect('protected page', '/customer', { status: 307 });
console.log('\n[links on public pages]');
await crawl(['/', '/auth']);

console.log('\n[customer]');
const customer = await webLogin(`anjali.customer@${DOMAIN}`);
if (customer) {
  await expect('page', '/customer', { cookie: customer });
  await expect('page', '/customer?category=Electrician', { cookie: customer });
  for (const a of ['/api/profile', '/api/workers?category=All', '/api/workers?category=Plumber', '/api/bookings?scope=active', '/api/bookings?scope=history', '/api/geocode?q=Andheri%20Mumbai', '/api/geocode?lat=19.12&lon=72.85'])
    await expect('api', a, { cookie: customer });
  await expect('forbidden', '/api/admin/workers', { cookie: customer, status: 403 });
  await expect('forbidden', '/api/builder', { cookie: customer, status: 403 });
  await expect('role redirect', '/admin', { cookie: customer, status: 307 });
}

console.log('\n[builder]');
const builder = await webLogin(`lodha.builder@${DOMAIN}`);
if (builder) {
  await expect('page', '/builder', { cookie: builder });
  await expect('api', '/api/builder', { cookie: builder });
}

console.log('\n[admin]');
const admin = await webLogin(`admin@${DOMAIN}`);
if (admin) {
  await expect('page', '/admin', { cookie: admin });
  for (const a of ['/api/admin/workers?status=PENDING', '/api/admin/workers?status=VERIFIED', '/api/admin/skills']) await expect('api', a, { cookie: admin });
}

console.log('\n[worker — portal APIs]');
const worker = await token(`ramesh.worker@${DOMAIN}`);
if (worker) {
  for (const a of ['/api/v1/workers/me', '/api/v1/workers/me/employments', '/api/v1/workers/me/attendance', '/api/v1/workers/me/wages', '/api/v1/workers/me/skills', '/api/v1/workers/me/skills/catalog', '/api/v1/workers/me/documents', '/api/v1/workers/me/schemes', '/api/v1/workers/me/opportunities', '/api/v1/me/notifications'])
    await expect('api', a, { token: worker });
  for (const a of ['/api/worker', '/api/bookings?scope=active', '/api/bookings?scope=history']) await expect('web api', a, { token: worker });
  await expect('forbidden', '/api/v1/contractors/me', { token: worker, status: 403 });
  await expect('forbidden', '/api/contractor', { token: worker, status: 403 });
}

console.log('\n[contractor — portal APIs]');
const contractor = await token(`manish.contractor@${DOMAIN}`);
if (contractor) {
  for (const a of ['/api/v1/contractors/me', '/api/v1/contractors/me/worksites', '/api/v1/contractors/me/jobs', '/api/v1/contractors/me/workforce', '/api/v1/contractors/me/attendance', '/api/v1/contractors/me/wages', '/api/v1/me/notifications'])
    await expect('api', a, { token: contractor });
  await expect('web api', '/api/contractor', { token: contractor });
  await expect('forbidden', '/api/v1/workers/me', { token: contractor, status: 403 });
}

console.log(`\n${checks - failures}/${checks} checks passed${failures ? ` — ${failures} FAILED` : ''}\n`);
process.exit(failures ? 1 : 0);
