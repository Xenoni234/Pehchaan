# Known issues (to revisit)

Found while analysing the codebase on 2026-11-30. Not fixed yet.

## 1. Git LFS rule vs. committed images
`.gitattributes` tracks `*.jpg`, `*.png` and other binaries with Git LFS, but
`worker-portal/public/images/construction-workers.jpg` and `worker-portrait.jpg`
were committed as plain blobs. Git now always shows them as modified, because the
LFS clean filter turns them into ~130-byte pointer files. **Do not commit them as
they are**: that would replace the real images with pointers and break them in the
portal. Fix by either running `git lfs migrate import` for those paths (and making
sure the Docker build fetches LFS objects), or removing image types from LFS
tracking.

## 2. Prisma schema can drift from Flyway
Flyway (`backend/src/main/resources/db/migration`) owns the database schema, but
`web/prisma/schema.prisma` is maintained by hand. Every new migration has to be
mirrored there manually. Add a CI check (for example `prisma db pull` against a
migrated database, then diff).

## 3. No tests for the web app's domain logic
The backend has controller and service tests, but `web/` has only a smoke script and
`worker-portal/` has none. The booking state machine, wage maths, ratings and
Aadhaar checks in `web/src/lib/` are untested.

## 4. One domain served by two servers
The worker and contractor APIs are split: some are Next.js routes (`/api/worker/*`,
`/api/contractor/*`) and some are Spring (`/api/v1/*`), all on the same tables. The
same rules (who may mark attendance, wage calculation) can end up implemented twice.

## 5. Voice: what is still open
Added with the voice assistant (see [VOICE.md](VOICE.md)).
- **No real phone number yet.** The phone line (IVR) is built and works in the browser simulator,
  but a telephony adapter (Exotel, Twilio…) still has to translate provider webhooks to
  `/api/voice/ivr` and delete recordings at the provider after posting them.
- **Speech recognisers hallucinate on noise.** Sarvam returned "हाँ हाँ हाँ" for steady
  background noise. This is guarded on the phone (steady noise isn't sent) and on the server
  (repeated single words count as noise), but it should be re-checked with real field recordings
  from construction sites.
- **Bhojpuri** has no Sarvam recogniser or voice of its own; it uses Hindi for both. Replies are
  written in Bhojpuri.
- **Pilot metrics** need real use to mean anything: the admin Voice tab shows them from day one, but the
  numbers are only demo traffic until a pilot runs. Saves made offline are not timed.
- **Spring backend** doesn't know about `attendance.daily_wage` (the wage spoken during voice
  attendance). The web payout calculation uses it, and the backend only reads the resulting wage
  records, so totals agree today; any future backend wage maths must use it too.
