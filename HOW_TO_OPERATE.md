# How to Operate Pehchaan

Pehchaan is a **Next.js 16** app. It stores data in **Supabase Postgres** (through Prisma) and has role-based login (phone + password, or OTP).

## 1. One-time setup

1. **Create a Supabase project** at https://supabase.com. In the project, open **Project Settings → Database → Connection string** and copy:
   - the **Transaction pooler** URL (port `6543`) → `DATABASE_URL`. Append `?pgbouncer=true&connection_limit=1` to it.
   - the **Session / direct** URL (port `5432`) → `DIRECT_URL`
2. **Configure the app:**
   ```bash
   cd pehchaan-app
   npm install
   ```
   Open `pehchaan-app/.env` and paste in the two URLs. `SESSION_SECRET` is already generated. `.env.example` lists every variable.
3. **Create the tables and load demo data:**
   ```bash
   npm run db:migrate   # applies prisma/migrations to Supabase
   npm run db:seed      # demo users, sites, bookings and reviews
   ```
   To wipe the database and start over, run `npm run db:reset`.
4. **Run the app** with `npm run dev`, then open http://localhost:3000.

## 2. Demo accounts

Every seeded account uses the password **`pehchaan123`**.

| Role | Phone | Name |
|---|---|---|
| Admin | 9999999999 | Pehchaan Admin |
| Customer | 6000000001 – 6000000005 | Anjali Deshmukh, Rohan Kadam, … |
| Worker (verified) | 7000000001 – 7000000008 | Ramesh Kumar (PCH-1001), … |
| Worker (pending verification) | 7000000009, 7000000010 | Raju Verma, Mukesh Paswan |
| Contractor | 8000000001 – 8000000005 | Manish Mehta (Mehta Enterprises), … |
| Builder | 9000000001 – 9000000005 | Lodha Group, … |

**OTP login:** on the Login screen choose **OTP** and send a code. In development the code appears on screen and in the server console. Real SMS (MSG91/Twilio) plugs into `src/lib/otp.js`.

## 3. How access works

- Logging in sets an httpOnly session cookie: a signed JWT that holds the user's id and role.
- `src/proxy.js` redirects signed-out users to `/auth`. It also sends users to their own dashboard if they open another role's page.
- Every API route checks the session and the role again on the server (`requireUser` in `src/lib/dal.js`). APIs never accept a phone number or ID to decide who the caller is.
- Admin accounts cannot be created through signup. They come only from the seed script, or are created directly in the database.

## 4. Walkthrough

### Worker verification
1. Sign up as a **Worker** with your Aadhaar number, category and daily rate. Your dashboard shows **"verification in progress"**, and you can't go online yet.
2. Log in as the **Admin** (`9999999999`) and open **/admin**. Approving the worker issues a Pehchaan ID (e.g. `PCH-7KQ2MX`). Rejecting requires a reason.
3. Only the last 4 digits of the Aadhaar number are stored; the full number is saved only as a keyed hash.

### Booking a worker (customer ↔ worker)
1. **Customer (`6000000001`):** set an address in **My Profile**. "Use my location" also enables distances. Then filter by category and click **Book Now**. Workers are sorted by real distance.
2. **Worker (`7000000001`):** the request appears under **Requests & jobs**. Click **Accept**, then **Start job**, then **Mark completed**.
3. The customer sees each status change on a timeline, which refreshes every few seconds. A booking can be cancelled while it is *Requested* or *Accepted*.
4. Once the job is completed, the customer clicks **Rate worker**. The worker's average rating updates immediately.
5. The worker's **Job Earnings** show today's and all-time totals from completed jobs.

### Site work (builder → contractor → worker)
1. **Builder (`9000000001`):** click **+ New site**, enter a name, area, GPS point and daily wage, then **Hire** a contractor for that site.
2. **Contractor (`8000000001`):** accept the request under **New Hire Requests**. Then assign workers to the site by Pehchaan ID.
3. **Worker:** in **Site Day** mode, tap **Mark Attendance (GPS Verified)**. The browser location must be within **300 m** of the site, and attendance can be marked once per day.
4. **Worker:** **Request Payout** bills the contractor for all unpaid days (days × site wage).
5. **Contractor:** **Mark paid** under **Wage Payouts**. The worker's site earnings update.
6. **Builder:** drag the progress slider, mark the site **Complete**, and **Rate** the contractor from the Contracts table.

Tip: to test GPS attendance from a desk, override the location in your browser's dev tools (Sensors → Location) using the site's coordinates.

## 5. Useful commands

```bash
npx prisma studio            # browse/edit the database at http://localhost:5555
npx prisma migrate dev       # after editing prisma/schema.prisma, creates a new migration
npm run lint && npm run build
```
