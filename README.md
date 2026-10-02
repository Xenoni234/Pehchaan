# Pehchaan

Pehchaan is an online platform akin to Rapido or Swiggy, specifically designed for blue-collar workers (aka laborers) such as carpenters, electricians, and naka workers. 

## The Problem
In India, laborers gather at "naka"s (intersections/squares) waiting for daily wage work. Often, they face issues like:
- Non-payment or underpayment by employers.
- Lack of formal identity and proof of work.
- Unreliable job security.
- Criminals hiding in unstructured crowds.
- Ignorance about government schemes intended for them.

## The Solution
Pehchaan aims to digitize this ecosystem by providing a reliable platform for booking and managing laborers.

### Key Features
1. **On-Demand Booking:** Users can easily book laborers, carpenters, electricians, etc. for daily work.
2. **Pehchaan ID:** A unique identity provided to registered laborers after background checks (criminal records, etc.), ensuring safety and formal identity.
3. **Contractor Management:** Contractors can hire laborers, keep track of them at various sites, and manage payments easily. Police verification becomes streamlined.
4. **Government Schemes Portal:** A dedicated section for workers to view and understand various government schemes designed for their benefit.
5. **Rating & Transparency System:** A robust rating system among the 4 user roles to maintain transparency and build trust.

## User Roles (4-Tier Architecture)

1. **Customer:**
   - Local individuals looking to hire naka workers for day jobs.
   - Can search, book, pay, and rate workers.

2. **Worker (Laborer):**
   - **Self-Day Mode:** Works like a Rapido driver; toggles "Online" to accept nearby job requests from customers.
   - **Site-Day Mode:** Assigned to a contractor; views contractor details, site location, and schedule.
   - Access to government schemes portal.

3. **Contractor:**
   - Hired by Builders.
   - Hires and manages multiple site workers.
   - Tracks worker attendance, site location, and payments.

4. **Builder:**
   - Hires contractors along with their team of workers.
   - Rates contractors based on performance.
   - Ensures reliable labor supply and transparency.

5. **Admin:** Verifies workers' background checks and issues Pehchaan IDs.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, plain CSS (glassmorphism theme), Leaflet + OpenStreetMap maps.
- **Backend:** Next.js Route Handlers (`src/app/api/**`), input validation with zod.
- **Database:** Supabase Postgres through Prisma ORM (`prisma/schema.prisma`, migrations in `prisma/migrations`).
- **Authentication:** custom session auth. Login is by phone + password (bcrypt) or OTP. The session is a JWT signed with `jose`, stored in an httpOnly cookie. Access is checked by role in `src/proxy.js` and again in every API route.
- **Location:** browser geolocation and haversine distance, used for nearby workers and GPS-verified attendance.

See [HOW_TO_OPERATE.md](HOW_TO_OPERATE.md) for setup, demo accounts and a walkthrough.

## What works today
- Role-based signup and login. Workers need admin verification before their Pehchaan ID is issued.
- Full booking lifecycle: request → accept/decline → start → complete, with customer cancellation and a status timeline.
- Ratings and reviews: customers rate workers; builders rate contractors.
- Sites: builders create sites and hire contractors, contractors assign workers by Pehchaan ID, workers mark GPS-verified attendance and request wage payouts, and contractors mark them paid.

## Roadmap
1. **Real SMS OTP** (MSG91/Twilio) with rate limiting.
2. **Live updates** through Supabase Realtime instead of polling, plus live worker GPS tracking during a job.
3. **In-app payments:** Razorpay/UPI escrow, where the customer pays up front and the money is released on completion.
4. **Hindi and Marathi UI**, voice- and icon-led screens for workers with low literacy, and a PWA for low-end Android phones.
5. **Stronger identity:** DigiLocker / Aadhaar e-KYC, police-verification document upload, and a QR code on the Pehchaan ID that can be scanned to verify it.
6. **Government schemes engine:** eligibility matching for e-Shram, the BOCW welfare board and PM-SYM.
7. **Dispute handling:** reporting non-payment, and an SOS button.
8. **Quality:** Vitest/Playwright tests, CI, Sentry, and deployment on Vercel + Supabase.

---
*Project Based Learning (PBL) Project*
