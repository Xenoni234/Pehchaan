# Pehchaan — verified workers, fair work

Pehchaan is a platform for India's daily-wage and blue-collar workers: naka workers, electricians, plumbers, carpenters, masons and painters. It works like Rapido or Snabbit for skilled help, and it gives every worker a **verified digital identity** with a record of work, wages and the welfare schemes meant for them.

## Quick start (demo)

```bash
cp .env.example .env        # fill in the Supabase values (see the comments in the file)
docker compose up --build   # first build takes a few minutes
```

Open **http://localhost:3000**. Everything runs behind one URL:

| URL | What |
|---|---|
| http://localhost:3000 | Customer site: book verified workers; builder and admin dashboards |
| http://localhost:3000/portal | Pehchaan Portal for workers and contractors |
| http://localhost:3000/verify/PEH-MH-DEMO01 | Public ID check (what the QR code on an ID card opens) |

Demo logins use the password **`pehchaan123`**: `anjali.customer@pehchaan-demo.example.com`, `ramesh.worker@…`, `manish.contractor@…`, `lodha.builder@…` and `admin@…` (all `@pehchaan-demo.example.com`). For an empty database, run `docker compose --profile seed run --rm seed` once to load demo data. See **[HOW_TO_OPERATE.md](HOW_TO_OPERATE.md)** for a 5-minute demo script.

## The problem
Labourers gather at *nakas* (street-corner hiring points) waiting for work. They face:
- non-payment and underpayment
- no identity or proof of work, which keeps them out of welfare schemes
- no job security
- unsafe, unverified hiring for customers

## What Pehchaan does

| For | Feature |
|---|---|
| **Workers** | **Pehchaan ID:** Aadhaar-checked and admin-verified, with a QR code anyone can scan to verify it. |
| | Go online for same-day jobs, with live location so customers see real distance. |
| | GPS-verified site attendance, plus check-out with hours worked. |
| | One-tap wage requests to the contractor. |
| | Wage statements, skills (verified by admin), documents, and welfare schemes (e-Shram, PM-SYM, PMSBY, PMJJBY, Ayushman Bharat, BOCW) with apply-and-track. |
| | Open site jobs from contractors, with one-tap apply. |
| | Hindi/English interface. |
| **Customers** | Rapido-style booking: pick a service, see verified workers nearby on a list or map, book, track live, call, pay (cash/UPI), then rate. |
| **Contractors** | Hire requests from builders; worksites with a GPS pin on a map; jobs and applicants; workforce; attendance with approval of GPS check-ins; wage records and payouts. |
| **Builders** | Create sites on a map, hire contractors, track progress, rate contractors. |
| **Admins** | Verify workers (this issues the Pehchaan ID), verify their skills, and track the voice pilot targets (share of days logged by voice, contractor minutes per day, saves on the 1st or 2nd try). |
| **Voice** | Speak Hindi, Marathi or Bhojpuri: contractors enrol workers and mark attendance; workers log their own work day (the contractor approves it), file wage complaints, ask about schemes and hear their record. Feature phones use a phone line. See **[VOICE.md](VOICE.md)**. |

## Architecture: one URL, three services, one database

```
 browser ──► gateway (nginx :3000) ─┬─ /portal/*  → Pehchaan Portal (React, static)
                                    ├─ /api/v1/*  → backend (Spring Boot :8081) ─┐
                                    └─ /*         → web (Next.js :3000) ─────────┤
                                                                                  ▼
                                       Supabase: Postgres (RLS on) · Auth · Storage
```

| Folder | Stack | Owns |
|---|---|---|
| `web/` | Next.js 16, React 19, Prisma 5, @supabase/ssr, Leaflet/OpenStreetMap | Customer booking, signup and login, bookings, reviews, builder contracts, admin verification, geocoding, live location |
| `worker-portal/` | React 19, Vite, TypeScript, React Router, Leaflet | Worker and contractor workspaces |
| `backend/` | Java 21, Spring Boot 3.4, Spring Security (Supabase JWT), JPA, **Flyway** | **The database schema** (V1–V13), worker and contractor APIs, document storage |
| `gateway/` | nginx | One origin for everything (no CORS) |

- **Login and roles:**
  - One login (Supabase Auth, email + password) works across both apps.
  - Each user's role is stored in `app_metadata`, which only the servers can set.
  - Every API checks the role again against the database.
- **Data protection:**
  - Row Level Security is enabled on every table, so the public anon key can't read or write data directly.
  - Aadhaar numbers are stored only as a keyed hash plus the last 4 digits.
- **Schema changes:** only through Flyway migrations in `backend/src/main/resources/db/migration`. `web/prisma/schema.prisma` mirrors the schema and is never migrated.

## Quality checks

```bash
cd backend && ./gradlew test                                  # 148 backend tests
cd web && npm run lint && npm test && npm run build              # npm test: 16 voice-understanding tests
cd worker-portal && npx tsc --noEmit && npm test && npm run build  # npm test: 15 voice-flow tests
node --env-file=.env web/scripts/smoke.mjs                    # 72 end-to-end checks against the running stack
```

## Roadmap
1. Phone OTP login (Supabase phone auth with an SMS provider).
2. Realtime updates (Supabase Realtime) instead of polling.
3. UPI escrow payments through Razorpay.
4. DigiLocker / Aadhaar e-KYC, plus police-verification document workflow.
5. Full Hindi and Marathi translation of every screen (the voice assistant already speaks all three languages).
6. Automatic welfare-scheme eligibility matching.
7. Dispute resolution for unpaid wages.

---
*Project Based Learning (PBL) project — Pehchaan team.*
