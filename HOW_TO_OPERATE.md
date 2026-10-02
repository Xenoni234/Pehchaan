# How to Operate Pehchaan

Pehchaan is three apps that share one Supabase project (see [README.md](README.md)).

## 1. Prerequisites
- Node.js 20 or newer (tested on 24)
- Java 21 or newer (tested on 24). The Gradle wrapper downloads Gradle itself.
- Optional: `psql` and `pg_dump` for backups and rollback (`brew install libpq`)

## 2. Environment files (one-time)
Each app has its own env file. **These files hold secrets: never commit or share them.** Each has an `.env.example` template beside it.

| File | Keys |
|---|---|
| `backend/.env` | `DB_URL`, `DB_USER`, `DB_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `CORS_ALLOWED_ORIGINS` |
| `worker-portal/.env.local` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`, `VITE_WEB_URL` |
| `web/.env` | `DATABASE_URL` (pooler, port 6543), `DIRECT_URL` (port 5432), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_PORTAL_URL`, `AADHAAR_SECRET` |

All three point at the **same** Supabase project. In `web/.env`, the database password must be URL-encoded (for example `@` becomes `%40`).

## 3. Run everything
```bash
./start-all.sh
```
Then open **http://localhost:3000**. To run the apps one at a time instead:
```bash
cd backend && set -a && source .env && set +a && ./gradlew bootRun   # :8080
cd worker-portal && npm install && npm run dev                       # :5173
cd web && npm install && npm run dev                                 # :3000
```

### One-time database setup (already done on the shared project)
1. **Migrations:** the backend applies Flyway migrations V1–V12 when it starts.
2. **RLS on Flyway's table:** after the first run of V12, run this once:
   ```sql
   ALTER TABLE flyway_schema_history ENABLE ROW LEVEL SECURITY;
   ```
   It can't run inside the migration itself, because Flyway holds a lock on that table while migrating.
3. **Demo data:** run `cd web && npm run db:seed`. It is safe to run again: it never deletes anything, and it also copies existing users' roles into their Supabase `app_metadata`.

## 4. Demo accounts
Every demo login uses the password **`pehchaan123`**.

| Role | Email | Notes |
|---|---|---|
| Admin | `admin@pehchaan-demo.example.com` | `/admin`: verify workers |
| Customer | `anjali.customer@…`, `rohan.customer@…`, `priya.customer@…` | Addresses and GPS already set |
| Worker (verified) | `ramesh.worker@…` (PEH-MH-DEMO01), `suresh.worker@…`, `amit.worker@…`, `vijay.worker@…`, `bablu.worker@…`, `salim.worker@…` | Ramesh and Vijay work at Andheri Heights |
| Worker (pending) | `raju.worker@…`, `mukesh.worker@…` | Waiting in the admin queue |
| Contractor | `manish.contractor@…` (Mehta Enterprises), `sanjay.contractor@…`, `vinod.contractor@…` | Manish has a pending hire request |
| Builder | `lodha.builder@…`, `oberoi.builder@…`, `godrej.builder@…` | |

`…` = `@pehchaan-demo.example.com`. The teammate's original test accounts still work with their own password:
- `pehchaan.worker.a+test@example.com`
- `pehchaan.worker.b+test@example.com`
- `pehchaan.contractor.a+test@example.com`
- `pehchaan.contractor.b+test@example.com`

## 5. Walkthrough across the apps
1. **Signup and verification:**
   1. Sign up at `/auth` as a **Worker**, giving an Aadhaar number, category and daily rate. The dashboard says verification is pending, and the worker can't go online.
   2. Log in as **Admin** and approve the worker in `/admin`. A `PEH-MH-XXXXXX` ID is issued and a notification appears in the worker's portal bell.
2. **On-demand booking:**
   1. As **Anjali (customer)**, book Ramesh.
   2. As **Ramesh**, go to the web Worker dashboard and **Accept**, then **Start job**, then **Mark completed**. The "New job request" notification also shows in his portal.
   3. As Anjali, give a rating. Ramesh's average rating updates.
3. **Worker portal hand-off:** a worker or contractor who logs into web chooses **Open Pehchaan Portal** and lands in the portal already signed in. They can also use **Portal ↗** in the header, or log in directly at http://localhost:5173/login.
4. **Site work:**
   1. As **Lodha (builder)**, click **+ New site** (use 📍 for GPS), then **Hire** a contractor.
   2. As **Manish (contractor)**, **Accept** in web. The site now appears in the **portal → Worksites**, where Manish can create jobs and assign workers under **Workforce**.
   3. As **Ramesh**, go to web → **Site Day** → **Mark Attendance (GPS Verified)**. The check-in only works within 300 m of the site; to test from a desk, use dev tools → Sensors → Location. The day appears in **portal → Attendance**.
   4. As Ramesh, click **Request Payout**. A PENDING record appears in Manish's **portal → Wages**.
   5. When Manish marks it **PAID**, Ramesh's web dashboard and portal **Wages & payments** both show it as paid.
5. **Wrapping up a site:** as Lodha, move the progress slider, click **Complete** on the site (this ends the assignments), and **Rate** the contractor.

## 6. Security model
- **Login:** Supabase Auth with email and password. The role lives in `app_metadata`, which only server code with the service-role key can set.
- **web:** `src/proxy.js` refreshes the session and does quick redirects based on role. Every API route then checks the user and role against the `users` table again (`requireUser` in `src/lib/dal.js`).
- **backend:** checks the Supabase JWT and reads the role from the `users` table, so `/workers/**` requires WORKER and `/contractors/**` requires CONTRACTOR.
- **Row Level Security is on for every table, with no policies.** The public anon key therefore can't read or write data through Supabase's REST API; only the two servers can, because they connect as the database owner.
- **Aadhaar:** only a keyed hash and the last 4 digits are stored.

## 7. Useful commands
```bash
cd backend && ./gradlew test                         # 148 backend tests
cd web && npm run lint && npm run build
cd worker-portal && npx tsc --noEmit && npm run build
cd worker-portal && node --env-file=.env.local e2e.mjs   # teammate's live E2E check
cd web && npx prisma db pull --print                 # see the live schema (compare with prisma/schema.prisma)
```
**Changing the schema:**
1. Add `backend/src/main/resources/db/migration/V13__…sql`.
2. Restart the backend so Flyway applies it.
3. Update `web/prisma/schema.prisma`.
4. Run `npx prisma generate`.

Never run `prisma migrate` or `prisma db push` here.
