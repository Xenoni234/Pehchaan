# Pehchaan

Pehchaan is a platform for blue-collar workers (naka workers, electricians, plumbers, carpenters, masons) that works like Rapido or Swiggy for daily-wage labour. It gives every worker a verified digital identity, a record of work and wages, and a fair way to be hired.

## The problem
Labourers gather at *nakas* (street-corner hiring points) waiting for daily work. They face non-payment and underpayment, have no formal identity or proof of work, have no job security, don't know about government schemes meant for them, and unverified crowds make hiring unsafe.

## What Pehchaan does
- **Pehchaan ID:** a worker signs up with their Aadhaar number; an admin verifies them and issues an ID such as `PEH-MH-7K29Q4`. Only verified workers can be hired.
- **On-demand hiring:** customers book nearby verified workers. The booking moves through requested → accepted → in progress → completed, and the customer then leaves a rating.
- **Site work:** builders create sites and hire contractors. Contractors manage jobs, workforce, attendance and wages. Workers check in with GPS on site and request their wages.
- **Worker record:** each worker has an identity card, employment history, attendance, wage slips, skills, documents and welfare-scheme applications.
- **Ratings and transparency:** customers rate workers, builders rate contractors, and notifications keep everyone informed.

## Architecture: three apps, one database

```
                ┌──────────────────────────── Supabase project ────────────────────────────┐
                │  Auth (email + password, role in app_metadata)      Postgres (RLS on)    │
                └───────▲───────────────────────────▲────────────────────────▲─────────────┘
                        │ session cookies            │ Prisma (server)        │ JDBC + Flyway
┌───────────────────────┴───────┐   hand-off   ┌─────┴────────────────────┐   │
│ web/  Next.js 16      :3000   │ ───────────► │ worker-portal/ React :5173│───┼──► backend/ Spring Boot :8080
│ landing · signup/login (all)  │  (/api/auth/ │ worker + contractor       │ JWT  /api/v1/workers/me/**
│ customer · builder · admin    │   portal)    │ workspaces                │      /api/v1/contractors/me/**
│ worker gigs + GPS check-in    │              └───────────────────────────┘
│ contractor hire requests      │
└───────────────────────────────┘
```

| Role | Uses | For |
|---|---|---|
| Customer | web | Find nearby verified workers, book, track, rate |
| Builder | web | Create sites, hire contractors, track progress, rate contractors |
| Admin | web | Verify workers and issue Pehchaan IDs |
| Worker | web + portal | **web:** go online for gigs, accept jobs, GPS check-in, request wages · **portal:** ID card, employment, attendance, wages, skills, documents, schemes, notifications |
| Contractor | web + portal | **web:** builder hire requests · **portal:** worksites, jobs, workforce, attendance, wage payments |

Both apps share the same tables. For example:
- A GPS check-in made in web appears in the portal's Attendance screen.
- A wage request made in web appears in the contractor's portal Wages screen, and once it's marked paid there, web shows it as paid.
- A site the builder hires a contractor for shows up in that contractor's portal Worksites.

| Folder | Stack | Owner of |
|---|---|---|
| `web/` | Next.js 16, React 19, Prisma 5, @supabase/ssr, zod, Leaflet | Signup (all roles), bookings, reviews, contracts, verification |
| `backend/` | Java 21, Spring Boot 3.4, Spring Security (Supabase JWT), JPA, **Flyway** | **The database schema**, worker and contractor APIs, document storage |
| `worker-portal/` | React 19, Vite, Tailwind, React Router, supabase-js | Worker and contractor workspaces |

The schema is changed **only** through Flyway migrations in `backend/src/main/resources/db/migration`. `web/prisma/schema.prisma` mirrors it and is never migrated.

See **[HOW_TO_OPERATE.md](HOW_TO_OPERATE.md)** to run it and **[ROLLBACK.md](ROLLBACK.md)** to undo the merge.

## Roadmap
1. Phone OTP login through Supabase phone auth plus an SMS provider (MSG91 or Twilio).
2. Supabase Realtime instead of polling, and live worker tracking during a job.
3. In-app payments: a Razorpay or UPI escrow that releases money when the job is completed.
4. Hindi and Marathi UI throughout (the portal already has a language toggle), voice-first screens, and a PWA.
5. DigiLocker or Aadhaar e-KYC, police-verification uploads, and a QR code on the ID that can be scanned to verify it.
6. Eligibility matching for welfare schemes (e-Shram, BOCW, PM-SYM).
7. Disputes: reporting non-payment, and an SOS button.
8. CI that runs the backend tests, web lint/build and the end-to-end scripts; deployment on Vercel, Render and Supabase.

---
*Project Based Learning (PBL) project. The `web/` app and the `backend/` + `worker-portal/` apps were built by two team members and merged on 2026-10-03.*
