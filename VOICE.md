# Pehchaan voice

Workers and contractors can use Pehchaan by speaking Hindi, Marathi or Bhojpuri, and by a plain
phone call when they have a feature phone.

- **Portal → Voice assistant** (`/portal/voice-assistant` for workers, `/portal/contractor/voice-assistant` for contractors)
- **Portal → Phone line**: the feature-phone call, simulated in the browser (`/portal/phone-line`)

Speech recognition and spoken replies use **Sarvam AI** (`saaras:v3` speech-to-text,
`bulbul:v3` text-to-speech).

## Setup

Add to the root `.env` (Docker) or `web/.env` (development):

```bash
SARVAM_API_KEY=...            # https://dashboard.sarvam.ai
IVR_WEBHOOK_SECRET=...        # any long random string; only needed for a real phone number
```

Without `SARVAM_API_KEY`, the voice endpoints answer "not configured" and the rest of Pehchaan
works as before. Run `docker compose up --build` once so the backend applies the V14 migration.

Optional settings: `SARVAM_STT_MODEL` (default `saaras:v3`), `SARVAM_TTS_MODEL` (`bulbul:v3`),
`SARVAM_TTS_SPEAKER` (`priya`).

## What it does

| | |
|---|---|
| **First screen** | Language tiles (हिन्दी, मराठी, भोजपुरी). Each label is spoken; "सुनिए" plays all three. |
| **Consent** | The consent is spoken before the first recording; recording starts only after "हाँ, सहमत हूँ". If the person declines, everything still works with buttons. |
| **Mic** | Hold to talk, with a 10-second limit, a countdown ring, a live level meter and a live transcript (re-transcribed every 1.5 s while speaking). |
| **Understanding** | Intents: register, attendance, complaint, schemes, my record. Hindi, Marathi and Bhojpuri in Devanagari or Latin, including Hinglish and Hindi-Marathi mixes. Bhojpuri forms such as "हमरा", "पइसा ना मिलल" and "दू हफ्ता" are the same intents. Numbers and money are understood as spoken: "आठ सौ" = 800, "साढ़े सात सौ" = 750, "आठशे" = 800, "डेढ़ हज़ार" = 1500, "do hafte" = 14 days. |
| **Replies** | Spoken in the chosen language, under 15 words, always ending with the next step. Every reply also appears as a card on screen. Bhojpuri replies use the Hindi voice. A chime plays when something is saved. |
| **Enrolment** (contractor) | Name → trade → past sites → phone → read-back → "हाँ" creates the worker and issues the Pehchaan ID. Admin verification follows as usual. |
| **Attendance** (contractor) | Site, date, head count and wage, e.g. "आज लोढा साइट पर बारह लोग आए, आठ सौ रुपये" in one sentence. Then the names are matched against the site's workers. An unknown name gets "विकास नया है? रजिस्टर करें?" and is enrolled onto the site, then the sheet resumes. Read-back, "हाँ", saved. |
| **Wage complaint** (worker) | "दो हफ्ते से आठ सौ रुपये नहीं मिले" becomes a ticket with a reference such as `PC-482913`, read back as "पी सी 482 913". The contractor is notified. |
| **Schemes** (worker) | BOCW days worked against the 90 needed, then PMSBY, then Ayushman Bharat, one at a time. |
| **My work day** (worker) | "आज अंधेरी हाइट्स पर काम किया" (or "हाज़िरी लगानी है"): site (asked only if they work at more than one), date, read-back, "हाँ". Saved as present but **not approved** (`attendance.marked_via = VOICE_SELF`). The contractor gets a "Work day to approve" notification and approves it in **Attendance**, like a GPS check-in. "काम किया पर पैसा नहीं मिला" stays a wage complaint. |
| **My record** (worker) | "मेरा रिकॉर्ड दिखाओ": days and earnings this month, and what is still owed. |

### Errors, by voice

- **Noise or silence**: "आवाज़ साफ़ नहीं आई, फ़ोन मुँह के पास लाकर दोबारा बोलिए।" Steady noise is caught on the phone itself, so it never reaches the server. Recognisers can "hear" words in noise; "हाँ हाँ हाँ" is rejected as noise, so no read-back is ever confirmed by noise.
- **Low confidence**: every field has a confidence score, and below 0.7 nothing is filled. Only the missing field is asked again; the assistant never guesses.
- **Read-back before every save.** A single field can be corrected ("नाम गलत है", "मजदूरी गलत है", "फोन नंबर गलत है"); only that field is asked again, then the read-back repeats.
- **Three failed tries** on a step switch it to buttons, a number pad or a text box, with the question shown above them.

### Privacy and connectivity

- Audio is held in memory only while it is being transcribed, on the phone and on the server. It is never written to disk, a database or a log.
- Only the transcript and the structured record are stored (`voice_interactions`, plus the record itself).
- Consent is recorded per user, language and channel (`voice_consents`).
- **Offline**: saves are queued on the phone, and the assistant says "इंटरनेट नहीं है, बाद में सेव होगा।". They sync, in order, when the connection returns. Each carries an id, so a save that syncs twice is stored once. A worker enrolled offline from an attendance sheet is attached to that sheet when both sync. Replies heard before are cached and also play offline. The mic needs internet, so offline the buttons take over.

## Pilot metrics

The targets promised in the Round 1 submission are measured on live data in **Admin → Voice** (`GET /api/admin/voice-metrics`, last 30 days):

| Target | How it is measured |
|---|---|
| ≥ 80% of working days logged by voice | `attendance` rows with `marked_via` `VOICE` or `VOICE_SELF`, out of all rows |
| Contractors spend < 2 min a day | After each attendance save the page posts its duration (`POST /api/voice/stats`); summed per contractor per day, median |
| ≥ 85% of voice entries saved on the 1st or 2nd try | Failed tries before each save (noise, not understood), from the same stats |
| Missed wage → recorded complaint | Median `pending_days` of complaints: how overdue the wage was when the worker spoke up |

The stats carry only the flow, language, duration and retry count, never audio or text.

## Phone line (feature phones)

A feature phone calls the Pehchaan number:
1. Language by key (1 हिन्दी, 2 मराठी, 3 भोजपुरी), then spoken consent.
2. Known callers (matched by phone number) get a menu: 1 complaint (a voice note), 2 my record, 3 schemes.
3. Unknown callers can register: they say their name as a voice note, confirm it by key, and pick their trade by key.

Three wrong tries end the call politely.

The flow is provider-neutral. A telephony adapter (Exotel, Twilio, Plivo…) posts each call event
to the webhook and plays back the returned actions:

```
POST /api/voice/ivr            header  X-IVR-Secret: $IVR_WEBHOOK_SECRET
     multipart or JSON: callId, from, event (start|digits|recording|timeout|hangup), digits,
                        audio (file) or audioBase64 + mimeType
→ { "actions": [
     { "type": "say", "text": "...", "lang": "hi" },        // play GET /api/voice/tts?lang=..&text=..
     { "type": "gather", "numDigits": 1, "timeoutSeconds": 8 },
     { "type": "record", "maxSeconds": 10, "beep": true },  // then post event=recording with the audio
     { "type": "hangup" } ] }
```

The adapter must delete each recording at the provider once it has been posted, to keep the
"audio deleted after processing" promise.

**Phone line** in the portal runs this same flow in the browser, as a call from the signed-in
user's own number (`/api/voice/ivr/simulate`).

## Code map

| Where | What |
|---|---|
| `web/src/lib/voice/nlu.js`, `numbers.js`, `translit.js` | Understanding: transliteration to one form, intents, fields with confidence, numbers and money |
| `web/src/lib/voice/sarvam.js` | Sarvam speech-to-text and text-to-speech (in memory; recent replies cached) |
| `web/src/lib/voice/service.js` | Enrol, attendance, complaint, record and schemes; consent and audit log |
| `web/src/lib/voice/ivr.js`, `ivrPrompts.js` | Phone line |
| `web/src/app/api/voice/*` | API routes (`workday` = a worker's own day; `stats` = save timings for the pilot metrics) |
| `web/src/app/api/admin/voice-metrics`, `web/src/app/admin/VoiceMetrics.js` | Pilot targets on the admin Voice tab |
| `worker-portal/src/voice/dialog.ts` | The conversation as a pure state machine (flows, read-back, corrections, fallbacks) |
| `worker-portal/src/voice/prompts.ts` | Every spoken reply, in three languages |
| `worker-portal/src/voice/audio.ts`, `speech.ts`, `outbox.ts` | Mic capture (16 kHz WAV, level, noise check), spoken replies and chime, offline queue |
| `backend/.../V14__voice.sql` | Schema: `wage_complaints`, `voice_attendance_logs`, `voice_consents`, `voice_interactions`, `voice_calls`, plus new columns on `workers` and `attendance`. Undo with `rollback/rollback_v14.sql`. |

## Tests

```bash
cd web && npm test               # understanding: languages, numbers, intents, corrections, prompt lengths
cd worker-portal && npm test     # every voice flow end to end from sentences, noise check, WAV encoding
```
