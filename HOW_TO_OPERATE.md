# How to Operate Pehchaan

## 1. Run it with Docker (recommended)
You only need **Docker Desktop**: no Java, Node or Gradle.

1. **Create the env file.**
   ```bash
   cp .env.example .env
   ```
   Fill it in from the Supabase dashboard of the project that holds the Pehchaan database:

   | `.env` key | Where to find it in Supabase |
   |---|---|
   | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API |
   | `DB_HOST`, `DB_USER`, `DB_PASSWORD` | Connect → **Session pooler** |
   | `AADHAAR_SECRET` | Any random 32+ character string. Keep it the same once workers have signed up. |
   | `SARVAM_API_KEY` | Optional, for voice: an API key from dashboard.sarvam.ai (see [VOICE.md](VOICE.md)). |

   - Use the pooler host (`aws-0-<region>.pooler.supabase.com`), **not** `db.<ref>.supabase.co`. That address is IPv6-only and fails on most networks.
   - Paste the password as plain text; it doesn't need URL-encoding.
2. **Start everything.**
   ```bash
   docker compose up --build
   ```
   The first build takes a few minutes. When the `gateway` container reports healthy, open **http://localhost:3000**.
3. **Load demo data** (only needed for an empty database; safe to repeat, never deletes):
   ```bash
   docker compose --profile seed run --rm seed
   ```
4. **Stop:** `docker compose down`.

What happens on start:
- The backend runs the database migrations (Flyway V1–V14).
- It creates the private `worker-documents` storage bucket if it's missing.
- Every service waits for the ones it depends on to be healthy.

**If port 3000 is busy**, set `APP_PORT=8088` in `.env` and open http://localhost:8088.

## 2. Demo accounts
All demo accounts use the password **`pehchaan123`**. Every email ends in `@pehchaan-demo.example.com`.

| Role | Login | Lands on |
|---|---|---|
| Customer | `anjali.customer@…` | http://localhost:3000/customer |
| Worker | `ramesh.worker@…` (ID `PEH-MH-DEMO01`) | http://localhost:3000/portal |
| Worker (pending verification) | `raju.worker@…` | Portal, with a "verification in progress" banner |
| Contractor | `manish.contractor@…` (Mehta Enterprises) | http://localhost:3000/portal/contractor |
| Builder | `lodha.builder@…` | http://localhost:3000/builder |
| Admin | `admin@…` | http://localhost:3000/admin |

## 3. Five-minute demo script
Use two browser windows: a normal one and a private one.

1. **Customer books a worker (Rapido-style).**
   1. Log in as **Anjali** on the main site.
   2. Pick **Electrician** and switch to **Map** to see verified workers as pins.
   3. Book **Ramesh**.
2. **Worker accepts.**
   1. In the other window, log in to the **portal** as **Ramesh** and open **Job requests**.
   2. Turn **online** (allow location access).
   3. **Accept**, then **Start job**, then **Mark job completed**. Anjali's tracker updates at each step and shows Ramesh's live position on the map.
3. **Customer pays and rates.** Anjali opens **Past**, clicks **Mark as paid** (Cash or UPI), then rates Ramesh. Ramesh's bell gets a "Payment received" notification.
4. **Identity anyone can trust.** In the portal, open **My identity**. Scan the QR code (or click it) to open the public verification page.
5. **Site work.**
   1. As **Lodha (builder)**, create a site by dropping a pin on the map, then **Hire** Manish.
   2. As **Manish**, open **Hire requests** in the portal and **Accept**. The site appears in **Worksites** with its map.
   3. Create a job. Ramesh sees it in **Opportunities** and applies. Manish sees the applicant on the job page and clicks **Assign to job**.
6. **Attendance and wages.**
   1. Ramesh goes to **Attendance**, clicks **Mark attendance (GPS)** within 300 m of the site, and later clicks **Check out**. To test from a desk, use dev tools → Sensors → Location.
   2. Manish clicks **Approve** in **Attendance**.
   3. Ramesh clicks **Request payment** in **Wages & payments**.
   4. Manish marks the payment **PAID** in **Wages**, and Ramesh sees it as paid.
7. **Admin.** Log in as **admin**. Approve a pending worker; this issues a `PEH-MH-…` ID. Then verify a skill under **Skills**.
8. **हिन्दी.** In the portal, switch the language selector at the top to हिन्दी.
9. **Voice** (needs `SARVAM_API_KEY`; allow the microphone when the browser asks).
   1. As **Manish**, open **Voice assistant**, pick **हिन्दी** and agree to recording.
   2. Hold the mic and say "नया मजदूर रजिस्टर करना है". Answer the name, trade, past sites and phone questions. At the read-back, try "नाम गलत है", then say "हाँ". A chime plays and the card shows the new Pehchaan ID.
   3. Say "आज अंधेरी हाइट्स साइट पर तीन लोग आए, आठ सौ रुपये", then the names ("रमेश कुमार, विजय नाइक और सुनील"), including one new name. Answer "हाँ" to register them, then "हाँ" to save the sheet.
   4. As **Ramesh**, choose **भोजपुरी** and say "हमरा आठ सौ रुपया ना मिलल दू हफ्ता से", then "हाँ". You get a complaint number, and Manish's bell shows the complaint. Then try "मेरा रिकॉर्ड दिखाओ" and "BOCW योजना बताओ".
   5. As **Ramesh**, say "आज अंधेरी हाइट्स पर काम किया", then "हाँ". Manish's bell shows "Work day to approve"; in **Attendance** the row says "Worker said by voice · needs approval". He clicks **Approve**.
   6. Turn the network off in dev tools and save something: it says "बाद में सेव होगा" and syncs when you're back online.
   7. Open **Phone line**, press **Call**, and use the keypad like a feature phone.
   8. As **admin**, open the **Voice** tab: the pilot targets (days logged by voice, contractor minutes per day, saves on the 1st or 2nd try, how overdue wages were when complained) from live data.

## 4. Run without Docker (development)
Use this to edit code with hot reload. You need Node 22+ and Java 21+.
```bash
./start-all.sh      # backend :8081, portal :5173, web :3000
```
Each app reads its own env file: `backend/.env`, `worker-portal/.env.local` and `web/.env`. See each folder's `.env.example`.

## 5. Checks
```bash
cd backend && ./gradlew test
cd web && npm run lint && npm test && npm run build
cd worker-portal && npx tsc --noEmit && npm test && npm run build
node --env-file=.env web/scripts/smoke.mjs     # with the stack running: logs in as every role, hits every page/API, crawls links
```

## 6. Changing the database
1. Add `backend/src/main/resources/db/migration/V15__….sql`. It applies on the next backend start.
2. Mirror the change in `web/prisma/schema.prisma`.
3. Run `npx prisma generate`.

Never run `prisma migrate` or `prisma db push` against this database. [ROLLBACK.md](ROLLBACK.md) explains how to undo the merge migrations (V12–V13); `rollback/rollback_v14.sql` undoes the voice migration (V14).
