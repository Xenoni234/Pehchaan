// The voice conversation as a pure state machine: (state, event, context) → new state, the replies
// to speak and show, and side effects for the page to run (save, load, chime). No I/O here, so every
// flow is unit-tested (dialog.test.ts).
//
// Rules it enforces:
//  • A field is filled only from speech understood with confidence ≥ 0.7; otherwise only that
//    field is asked again. Nothing is guessed.
//  • Every save is preceded by a read-back and an explicit "haan"; "naam galat hai" re-asks just
//    that field and returns to the read-back.
//  • Three failed tries on a step (noise, not understood) switch that step to buttons/number pad.
import {
  PROMPTS, say, tradeName, dateName, groupPhone, spokenReference, fmt, FIELD_LABELS,
  type Lang, type Flow, type Field,
} from "./prompts.ts"

export const CONFIDENCE_THRESHOLD = 0.7
export const MAX_ATTEMPTS = 3

// ---- Shapes from the server (/api/voice/understand, /api/voice/context) ----

export interface Understood {
  value: unknown
  confidence: number
  none?: boolean
  partial?: boolean
  spoken?: string | string[]
  label?: string
}
export interface NamesUnderstood {
  all: boolean
  matched: { id: string; name: string; score: number }[]
  unknown: { name: string; spoken: string; closest?: string }[]
  confidence: number
}
export interface NluResult {
  transcript: string
  noise: boolean
  intent: { value: Flow; confidence: number } | null
  yes: boolean | null
  correction: Field | null
  command: "cancel" | "repeat" | "help" | null
  fields: Partial<Record<Field, Understood | NamesUnderstood>>
}
export interface SiteWorker { id: string; workerId: string; name: string; dailyWage: number | null }
export interface VoiceContext {
  role: "WORKER" | "CONTRACTOR"
  name?: string | null
  pehchaanId?: string | null
  sites?: { id: string; name: string; dailyWage: number | null; workers: SiteWorker[] }[]
  employments?: { id: string; label: string; siteName: string; contractorName: string; active: boolean }[]
}
export interface RecordData {
  name: string
  pehchaanId: string | null
  verificationStatus: string
  daysThisMonth: number
  earnedThisMonth: number
  daysLast12Months: number
  paidTotal: number
  pendingTotal: number
  currentSite: { name: string; contractorName: string } | null
  openComplaints: { reference: string; amount: number | null }[]
}
export interface SchemeData {
  bocw: { daysWorked: number; requiredDays: number; remainingDays: number; eligible: boolean; details: string; name: string }
  pmsby: { details: string; name: string }
  ayushman: { details: string; name: string }
}

// ---- Conversation state ----

export interface Slot { value: unknown; display: string; spoken: string }
export interface PersonRef { id?: string; ref?: string; name: string }
export type Step = "home" | "ask" | "confirm" | "whichField" | "unknownName" | "scheme" | "saving" | "loading"

export interface DialogState {
  lang: Lang
  today: string // YYYY-MM-DD in India
  flow: Flow | null
  step: Step
  field: Field | null
  slots: Partial<Record<Field, Slot>>
  attempts: Record<string, number>
  unknownQueue: { name: string; spoken: string }[]
  people: PersonRef[] // attendance: workers matched by name (or enrolled just now)
  parent: DialogState | null // attendance paused while a new name is enrolled
  clientRef: string
  transcripts: string[]
  schemeStage: "pmsby" | "ayushman" | null
  schemeData: SchemeData | null
  lastReplies: Reply[]
}

export type Card =
  | { kind: "prompt"; field?: Field }
  | { kind: "readback"; flow: Flow; rows: { field: Field; label: string; value: string }[]; note?: string }
  | { kind: "saved"; flow: Flow; big?: string; queued?: boolean; rows?: { label: string; value: string }[] }
  | { kind: "record"; data: RecordData }
  | { kind: "schemes"; data: SchemeData; stage: "bocw" | "pmsby" | "ayushman" }
  | { kind: "link"; to: string }
  | { kind: "error" }
  | { kind: "info" }

export interface Reply { text: string; card: Card }

/** Flows that end in a save. "workday" is a worker telling their contractor they worked that day. */
export type SaveFlow = "register" | "attendance" | "complaint" | "workday"

export type Effect =
  | { kind: "save"; flow: SaveFlow; payload: Record<string, unknown>; clientRef: string }
  | { kind: "load"; what: "record" | "schemes" }
  | { kind: "reparse"; text: string; flow: Flow }
  | { kind: "chime" }

export type DialogEvent =
  | { type: "nlu"; result: NluResult; open?: boolean }
  | { type: "noise" }
  | { type: "start"; flow: Flow }
  | { type: "input"; field: Field; value: unknown; display?: string; spoken?: string }
  | { type: "answer"; yes: boolean }
  | { type: "correct"; field: Field }
  | { type: "cancel" }
  | { type: "saved"; flow: SaveFlow; result: Record<string, unknown> }
  | { type: "queued"; flow: SaveFlow; clientRef: string }
  | { type: "saveFailed"; code?: string }
  | { type: "loaded"; what: "record"; data: RecordData }
  | { type: "loaded"; what: "schemes"; data: SchemeData }
  | { type: "loadFailed" }
  | { type: "micUnavailable"; reason: "denied" | "offline" }

export interface Output { state: DialogState; replies: Reply[]; effects: Effect[] }

const FLOW_FIELDS: Record<SaveFlow, Field[]> = {
  register: ["name", "trade", "pastSites", "phone"],
  attendance: ["site", "date", "count", "names", "wage"],
  complaint: ["amount", "days", "employment"],
  workday: ["employment", "date"],
}

/** A worker's current sites: the ones a spoken work day can be logged against. */
const activeEmployments = (ctx: VoiceContext) => (ctx.employments ?? []).filter((e) => e.active)

/** Workers speak of "attendance" as their own day of work; that is the workday flow for them. */
function asFlow(intent: Flow | null, ctx: VoiceContext): Flow | null {
  return intent === "attendance" && ctx.role === "WORKER" ? "workday" : intent
}

const newRef = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9-]/g, "")

export function initialState(lang: Lang, today: string): DialogState {
  return {
    lang, today, flow: null, step: "home", field: null, slots: {}, attempts: {}, unknownQueue: [], people: [],
    parent: null, clientRef: newRef(), transcripts: [], schemeStage: null, schemeData: null, lastReplies: [],
  }
}

/** What the server should listen for next (passed with the recording). */
export function expectation(state: DialogState): { flow: Flow | null; expect: string; siteId?: string } {
  const siteId = (state.parent?.slots.site?.value ?? state.slots.site?.value) as string | undefined
  const expect =
    state.step === "ask" && state.field ? state.field
      : state.step === "confirm" ? "confirm"
        : state.step === "whichField" ? "whichField"
          : state.step === "unknownName" || state.step === "scheme" ? "yesno"
            : "intent"
  return { flow: state.flow, expect, ...(siteId && { siteId }) }
}

/** The key failures are counted under for the current step. */
const attemptKey = (s: DialogState) => (s.step === "ask" && s.field ? s.field : s.step === "home" ? "intent" : s.step)

/** Whether the current step has switched to buttons / number pad after three failures. */
export function isFallback(state: DialogState): boolean {
  return (state.attempts[attemptKey(state)] ?? 0) >= MAX_ATTEMPTS
}

// ---- Helpers ----

const P = (s: DialogState) => PROMPTS[s.lang]
const reply = (text: string, card: Card = { kind: "info" }): Reply => ({ text, card })

function fieldsFor(state: DialogState, ctx: VoiceContext): Field[] {
  if (state.flow === "complaint") {
    return FLOW_FIELDS.complaint.filter((f) => f !== "employment" || (ctx.employments?.length ?? 0) > 1)
  }
  if (state.flow === "workday") {
    return FLOW_FIELDS.workday.filter((f) => f !== "employment" || activeEmployments(ctx).length > 1)
  }
  if (state.flow === "register" || state.flow === "attendance") return FLOW_FIELDS[state.flow]
  return []
}

function siteWorkers(state: DialogState, ctx: VoiceContext): SiteWorker[] {
  const siteId = state.slots.site?.value
  return ctx.sites?.find((s) => s.id === siteId)?.workers ?? []
}

/** Turns an understood (or typed) value into a slot with what to show and what to say. */
function makeSlot(state: DialogState, field: Field, u: Understood, ctx: VoiceContext): Slot | null {
  const { lang } = state
  const none = { hi: "कुछ नहीं", mr: "काही नाही", bho: "कुछ ना" }[lang]
  switch (field) {
    case "name": {
      const value = String(u.value)
      return { value, display: value, spoken: (u.spoken as string) || value }
    }
    case "trade":
      return { value: u.value, display: tradeName(lang, String(u.value)), spoken: tradeName(lang, String(u.value)) }
    case "pastSites": {
      const list = (u.value as string[]) ?? []
      const spoken = Array.isArray(u.spoken) && u.spoken.length ? u.spoken.join(", ") : list.join(", ")
      return { value: list, display: list.length ? list.join(", ") : none, spoken: list.length ? spoken : none }
    }
    case "phone": {
      if (u.none || u.value === null) return { value: null, display: "—", spoken: "" }
      const digits = String(u.value)
      if (!/^[6-9]\d{9}$/.test(digits)) return null
      return { value: digits, display: groupPhone(digits), spoken: groupPhone(digits) }
    }
    case "site": {
      const site = ctx.sites?.find((s) => s.id === u.value)
      if (!site) return null
      return { value: site.id, display: site.name, spoken: site.name }
    }
    case "date": {
      const ymd = String(u.value)
      return { value: ymd, display: ymd.split("-").reverse().join("/"), spoken: dateName(lang, ymd, state.today) }
    }
    case "count":
    case "days": {
      const n = Number(u.value)
      if (!Number.isFinite(n) || n < 0) return null
      return { value: n, display: String(n), spoken: String(n) }
    }
    case "wage":
    case "amount": {
      if (u.none || u.value === null) return { value: null, display: "—", spoken: "" }
      const n = Number(u.value)
      if (!Number.isFinite(n) || n < 0) return null
      return { value: n, display: `₹${fmt.rupees(n)}`, spoken: fmt.rupees(n) }
    }
    case "employment": {
      const e = ctx.employments?.find((x) => x.id === u.value)
      if (!e) return null
      return { value: e.id, display: e.label, spoken: e.siteName }
    }
    case "names":
      return null // handled by applyNames
  }
}

/** Attendance names: matched workers fill the list; unheard-of names queue "X naya hai?". */
function applyNames(state: DialogState, u: NamesUnderstood, ctx: VoiceContext): DialogState | null {
  if (u.confidence < CONFIDENCE_THRESHOLD) return null
  if (u.matched.some((m) => m.score < CONFIDENCE_THRESHOLD)) return null // two workers sound alike: ask again
  const workers = siteWorkers(state, ctx)
  const matched = u.all ? workers.map((w) => ({ id: w.id, name: w.name })) : u.matched.map((m) => ({ id: m.id, name: m.name }))
  const people = [...state.people]
  for (const m of matched) if (!people.some((p) => p.id === m.id)) people.push(m)
  const unknownQueue = [...state.unknownQueue, ...u.unknown.filter((x) => !state.unknownQueue.some((q) => q.name === x.name)).map(({ name, spoken }) => ({ name, spoken }))]
  return {
    ...state,
    people,
    unknownQueue,
    slots: { ...state.slots, names: namesSlot(people) },
  }
}

const namesSlot = (people: PersonRef[]): Slot => ({
  value: people,
  display: people.map((p) => p.name).join(", ") || "—",
  spoken: String(people.length),
})

/** Fills every field of the flow understood with enough confidence. Returns the fields filled. */
function applyFields(state: DialogState, fields: NluResult["fields"], ctx: VoiceContext): { state: DialogState; filled: Field[] } {
  let next = state
  const filled: Field[] = []
  for (const field of fieldsFor(state, ctx)) {
    const u = fields[field]
    if (!u) continue
    if (field === "names") {
      const withNames = applyNames(next, u as NamesUnderstood, ctx)
      if (withNames) {
        next = withNames
        filled.push("names")
      }
      continue
    }
    const understood = u as Understood
    if (understood.confidence < CONFIDENCE_THRESHOLD) continue
    const slot = makeSlot(next, field, understood, ctx)
    if (slot) {
      next = { ...next, slots: { ...next.slots, [field]: slot } }
      filled.push(field)
    }
  }
  return { state: next, filled }
}

function goHome(state: DialogState, text: string, card: Card = { kind: "info" }): Output {
  const home: DialogState = { ...initialState(state.lang, state.today) }
  return { state: { ...home, lastReplies: [reply(text, card)] }, replies: [reply(text, card)], effects: [] }
}

function readback(state: DialogState, ctx: VoiceContext): Reply {
  const { lang } = state
  const s = state.slots
  const labels = FIELD_LABELS[lang]
  const rows = fieldsFor(state, ctx).filter((f) => s[f]).map((f) => ({ field: f, label: labels[f], value: s[f]!.display }))
  if (state.flow === "register") {
    return reply(
      say(lang, P(state).readback.register, { name: s.name!.spoken, trade: s.trade!.spoken, phone: s.phone?.spoken ?? "" }),
      { kind: "readback", flow: "register", rows }
    )
  }
  if (state.flow === "attendance") {
    const count = Number(s.count!.value)
    const named = state.people.length
    const note = count !== named ? { hi: `${count} लोग बोले, ${named} नाम मिले।`, mr: `${count} लोक सांगितले, ${named} नावे मिळाली।`, bho: `${count} लोग कहलीं, ${named} नाम मिलल।` }[lang] : undefined
    return reply(
      say(lang, P(state).readback.attendance, { site: s.site!.spoken, date: s.date!.spoken, count, names: named, wage: s.wage!.spoken }),
      { kind: "readback", flow: "attendance", rows, note }
    )
  }
  if (state.flow === "workday") {
    return reply(
      say(lang, P(state).readback.workday, { site: s.employment!.spoken, date: s.date!.spoken }),
      { kind: "readback", flow: "workday", rows }
    )
  }
  // complaint
  const parts: string[] = []
  const amount = s.amount?.value as number | null | undefined
  const days = s.days?.value as number | null | undefined
  if (amount) parts.push({ hi: `${fmt.rupees(amount)} रुपये`, mr: `${fmt.rupees(amount)} रुपये`, bho: `${fmt.rupees(amount)} रुपया` }[lang])
  if (days) parts.push({ hi: `${days} दिन से`, mr: `${days} दिवसांपासून`, bho: `${days} दिन से` }[lang])
  if (s.employment) parts.push(s.employment.spoken)
  const what = parts.join(", ") || { hi: "पैसे नहीं मिले", mr: "पैसे मिळाले नाहीत", bho: "पइसा ना मिलल" }[lang]
  return reply(say(lang, P(state).readback.complaint, { what }), { kind: "readback", flow: "complaint", rows })
}

/** Moves to whatever comes next: a queued unknown name, the next missing field, or the read-back. */
function advance(state: DialogState, ctx: VoiceContext, lead: Reply[] = []): Output {
  if (state.flow === "attendance" && state.unknownQueue.length) {
    const next = { ...state, step: "unknownName" as Step, field: null }
    const r = reply(say(state.lang, P(state).unknownName, { name: state.unknownQueue[0].spoken }), { kind: "prompt" })
    return out(next, [...lead, r])
  }
  const missing = fieldsFor(state, ctx).find((f) => !(f in state.slots))
  if (missing) {
    const next = { ...state, step: "ask" as Step, field: missing }
    const prompt = state.parent && missing === "trade" && !lead.length
      ? say(state.lang, P(state).enrolForAttendance, { name: state.slots.name?.spoken ?? "" })
      : say(state.lang, P(state).ask[missing])
    return out(next, [...lead, reply(prompt, { kind: "prompt", field: missing })])
  }
  const next = { ...state, step: "confirm" as Step, field: null }
  return out(next, [...lead, readback(next, ctx)])
}

function out(state: DialogState, replies: Reply[], effects: Effect[] = []): Output {
  return { state: { ...state, lastReplies: replies.length ? replies : state.lastReplies }, replies, effects }
}

/** One failed try at the current step (noise or not understood). */
function fail(state: DialogState, ctx: VoiceContext, noise: boolean): Output {
  const key = attemptKey(state)
  const attempts = { ...state.attempts, [key]: (state.attempts[key] ?? 0) + 1 }
  const next = { ...state, attempts }
  const p = P(state)
  if (attempts[key] >= MAX_ATTEMPTS) {
    const r = reply(p.fallback, { kind: "prompt", field: state.field ?? undefined })
    return out(next, noise ? [reply(p.noise, { kind: "error" }), r] : [r])
  }
  if (noise) return out(next, [reply(p.noise, { kind: "error" })])
  switch (state.step) {
    case "home":
      return out(next, [reply(p.notUnderstood[ctx.role], { kind: "prompt" })])
    case "ask":
      return out(next, [reply(say(state.lang, p.askAgain[state.field!]), { kind: "prompt", field: state.field! })])
    case "confirm":
      return out(next, [readback(next, ctx)])
    case "whichField":
      return out(next, [reply(p.whichField[state.flow as "register"], { kind: "prompt" })])
    case "unknownName":
      return out(next, [reply(say(state.lang, p.unknownName, { name: state.unknownQueue[0]?.spoken ?? "" }), { kind: "prompt" })])
    default:
      return out(next, [reply(p.home[ctx.role], { kind: "prompt" })])
  }
}

function startFlow(state: DialogState, flow: Flow, ctx: VoiceContext): Output {
  const p = P(state)
  const fresh: DialogState = { ...initialState(state.lang, state.today), flow, step: "ask" }
  if (ctx.role === "WORKER" && flow === "attendance") return startFlow(state, "workday", ctx)
  if (ctx.role === "CONTRACTOR" && flow === "workday") return startFlow(state, "attendance", ctx)
  const workerOnly = flow === "complaint" || flow === "workday" || flow === "schemes" || flow === "record"
  if (ctx.role === "CONTRACTOR" && workerOnly) return goHome(state, p.contractorOnlyWorker)
  if (ctx.role === "WORKER" && flow === "register") {
    return goHome(state, say(state.lang, p.workerRegistered), { kind: "saved", flow: "register", big: ctx.pehchaanId ?? undefined })
  }
  if (flow === "record" || flow === "schemes") {
    return out({ ...fresh, step: "loading" }, [], [{ kind: "load", what: flow }])
  }
  let next = fresh
  if (flow === "attendance") {
    const sites = ctx.sites ?? []
    if (!sites.length) return goHome(state, p.noSites)
    if (sites.length === 1) next = { ...next, slots: { site: { value: sites[0].id, display: sites[0].name, spoken: sites[0].name } } }
  }
  if (flow === "workday") {
    const active = activeEmployments(ctx)
    // Not on any site yet: a work day has no contractor to confirm it.
    if (!active.length) return goHome(state, p.workerAttendance, { kind: "link", to: "/attendance" })
    if (active.length === 1) {
      const e = active[0]
      next = { ...next, slots: { employment: { value: e.id, display: e.label, spoken: e.siteName } } }
    }
  }
  if (flow === "complaint" && ctx.employments?.length === 1) {
    const e = ctx.employments[0]
    next = { ...next, slots: { employment: { value: e.id, display: e.label, spoken: e.siteName } } }
  }
  return advance(next, ctx)
}

function savePayload(state: DialogState): Effect {
  const s = state.slots
  const transcript = state.transcripts.join(" | ").slice(0, 3900)
  // Failed tries before this save (noise, not understood): feeds the "saved on 1st or 2nd try" metric.
  const retries = Object.values(state.attempts).reduce((a, b) => a + b, 0)
  if (state.flow === "register") {
    const parent = state.parent
    return {
      kind: "save",
      flow: "register",
      clientRef: state.clientRef,
      payload: {
        lang: state.lang,
        name: s.name!.value,
        trade: s.trade!.value,
        pastSites: s.pastSites?.value ?? [],
        phone: s.phone?.value ?? null,
        transcript,
        clientRef: state.clientRef,
        retries,
        ...(parent?.slots.site && { worksiteId: parent.slots.site.value }),
        ...(parent?.slots.wage?.value != null && { dailyWage: parent.slots.wage.value }),
      },
    }
  }
  if (state.flow === "attendance") {
    return {
      kind: "save",
      flow: "attendance",
      clientRef: state.clientRef,
      payload: {
        lang: state.lang,
        worksiteId: s.site!.value,
        date: s.date!.value,
        workerCount: s.count!.value,
        dailyWage: s.wage!.value,
        employmentIds: state.people.filter((p) => p.id).map((p) => p.id),
        // Workers enrolled while offline: their assignment ids are filled in when the queue syncs.
        employmentRefs: state.people.filter((p) => !p.id && p.ref).map((p) => p.ref),
        transcript,
        clientRef: state.clientRef,
        retries,
      },
    }
  }
  if (state.flow === "workday") {
    return {
      kind: "save",
      flow: "workday",
      clientRef: state.clientRef,
      payload: { lang: state.lang, employmentId: s.employment!.value, date: s.date!.value, transcript: transcript || "(voice work day)", clientRef: state.clientRef, retries },
    }
  }
  return {
    kind: "save",
    flow: "complaint",
    clientRef: state.clientRef,
    payload: {
      lang: state.lang,
      employmentId: s.employment?.value ?? null,
      amount: s.amount?.value ?? null,
      pendingDays: s.days?.value ?? null,
      transcript: transcript || "(voice complaint)",
      clientRef: state.clientRef,
      retries,
    },
  }
}

/** Ends an enrolment started from an attendance sheet: back to the sheet with the new worker on it. */
function resumeParent(state: DialogState, ctx: VoiceContext, person: PersonRef, lead: Reply[]): Output {
  const parent = state.parent!
  const people = [...parent.people, person]
  const resumed: DialogState = {
    ...parent,
    people,
    unknownQueue: parent.unknownQueue.slice(1),
    slots: { ...parent.slots, names: namesSlot(people) },
  }
  return advance(resumed, ctx, lead)
}

// ---- The reducer ----

export function step(state: DialogState, event: DialogEvent, ctx: VoiceContext): Output {
  const p = P(state)
  switch (event.type) {
    case "cancel":
      return goHome(state, p.cancelled)

    case "micUnavailable": {
      const key = attemptKey(state)
      const next = { ...state, attempts: { ...state.attempts, [key]: MAX_ATTEMPTS } }
      return out(next, [reply(event.reason === "denied" ? p.micDenied : p.offlineMic, { kind: "error" })])
    }

    case "noise":
      return fail(state, ctx, true)

    case "start":
      return startFlow(state, event.flow, ctx)

    case "input": {
      // Typed or tapped value (buttons / number pad): fully confident.
      if (event.field === "names") {
        const ids = event.value as string[]
        const workers = siteWorkers(state, ctx)
        const people = workers.filter((w) => ids.includes(w.id)).map((w) => ({ id: w.id, name: w.name }))
        return advance({ ...state, people, slots: { ...state.slots, names: namesSlot(people) } }, ctx)
      }
      const slot = makeSlot(state, event.field, { value: event.value, confidence: 1, none: event.value === null, spoken: event.spoken }, ctx)
      if (!slot) return fail(state, ctx, false)
      return advance({ ...state, slots: { ...state.slots, [event.field]: slot } }, ctx)
    }

    case "answer":
      return onYesNo(state, event.yes, ctx)

    case "correct":
      return onCorrection(state, event.field, ctx)

    case "saved": {
      const effects: Effect[] = [{ kind: "chime" }]
      const r = event.result
      if (event.flow === "register") {
        const saved = reply(say(state.lang, p.saved.register, { name: state.slots.name?.spoken ?? "" }), {
          kind: "saved",
          flow: "register",
          big: String(r.pehchaanId ?? ""),
          rows: [{ label: FIELD_LABELS[state.lang].name, value: state.slots.name?.display ?? "" }],
        })
        if (state.parent && r.employmentId) {
          const o = resumeParent(state, ctx, { id: String(r.employmentId), name: String(r.name ?? state.slots.name?.value) }, [saved])
          return { ...o, effects }
        }
        const home = goHome(state, saved.text, saved.card)
        return { ...home, effects }
      }
      if (event.flow === "attendance") {
        const count = Number(r.marked ?? 0) + Number(r.alreadyMarked ?? 0)
        const home = goHome(state, say(state.lang, p.saved.attendance, { count }), { kind: "saved", flow: "attendance", rows: [
          { label: FIELD_LABELS[state.lang].site, value: state.slots.site?.display ?? "" },
          { label: FIELD_LABELS[state.lang].date, value: state.slots.date?.display ?? "" },
          { label: FIELD_LABELS[state.lang].names, value: String(count) },
        ] })
        return { ...home, effects }
      }
      if (event.flow === "workday") {
        const home = goHome(state, say(state.lang, p.saved.workday), { kind: "saved", flow: "workday", rows: [
          { label: FIELD_LABELS[state.lang].employment, value: state.slots.employment?.display ?? "" },
          { label: FIELD_LABELS[state.lang].date, value: state.slots.date?.display ?? "" },
        ] })
        return { ...home, effects }
      }
      const ref = String(r.reference ?? "")
      const home = goHome(state, say(state.lang, p.saved.complaint, { ref: spokenReference(ref) }), { kind: "saved", flow: "complaint", big: ref })
      return { ...home, effects }
    }

    case "queued": {
      const queued = reply(p.savedOffline, { kind: "saved", flow: event.flow, queued: true })
      if (event.flow === "register" && state.parent) {
        return resumeParent(state, ctx, { ref: event.clientRef, name: String(state.slots.name?.value ?? "") }, [queued])
      }
      return goHome(state, queued.text, queued.card)
    }

    case "saveFailed": {
      if (event.code === "phone_taken") {
        const slots = { ...state.slots }
        delete slots.phone
        return out({ ...state, slots, step: "ask", field: "phone" }, [reply(p.phoneTaken, { kind: "prompt", field: "phone" })])
      }
      return out({ ...state, step: "confirm" }, [reply(p.saveFailed, { kind: "error" })])
    }

    case "loaded": {
      if (event.what === "record") {
        const d = event.data
        return goHome(state, say(state.lang, p.record, { days: d.daysThisMonth, earned: fmt.rupees(d.earnedThisMonth), pending: fmt.rupees(d.pendingTotal) }), { kind: "record", data: d })
      }
      const d = event.data
      const text = d.bocw.eligible
        ? say(state.lang, p.bocwDone, { days: d.bocw.daysWorked })
        : say(state.lang, p.bocw, { days: d.bocw.daysWorked, remaining: d.bocw.remainingDays })
      const next: DialogState = { ...state, flow: "schemes", step: "scheme", schemeStage: "pmsby", schemeData: d }
      return out(next, [reply(text, { kind: "schemes", data: d, stage: "bocw" })])
    }

    case "loadFailed":
      return goHome(state, p.loadFailed, { kind: "error" })

    case "nlu":
      return onUnderstood(state, event.result, ctx, event.open ?? false)
  }
}

function onYesNo(state: DialogState, yes: boolean, ctx: VoiceContext): Output {
  const p = P(state)
  switch (state.step) {
    case "confirm":
      if (yes) return out({ ...state, step: "saving" }, [], [savePayload(state)])
      return out({ ...state, step: "whichField" }, [reply(p.whichField[state.flow as "register"], { kind: "prompt" })])
    case "unknownName": {
      const [first, ...rest] = state.unknownQueue
      if (!first) return advance(state, ctx)
      if (!yes) return advance({ ...state, unknownQueue: rest }, ctx)
      // Enrol the new worker, then come back to this sheet.
      const child: DialogState = {
        ...initialState(state.lang, state.today),
        flow: "register",
        step: "ask",
        parent: state,
        slots: { name: { value: first.name, display: first.name, spoken: first.spoken } },
      }
      return advance(child, ctx)
    }
    case "scheme": {
      const data = state.schemeData
      if (!yes || !data) return goHome(state, p.home[ctx.role])
      if (state.schemeStage === "pmsby") {
        return out({ ...state, schemeStage: "ayushman" }, [reply(p.pmsby, { kind: "schemes", data, stage: "pmsby" })])
      }
      return goHome(state, p.ayushman, { kind: "schemes", data, stage: "ayushman" })
    }
    default:
      return fail(state, ctx, false)
  }
}

function onCorrection(state: DialogState, field: Field, ctx: VoiceContext): Output {
  if (!fieldsFor(state, ctx).includes(field) && !(field === "site" && state.flow === "register")) return fail(state, ctx, false)
  // In enrolment, "site galat hai" means the past sites.
  const target: Field = field === "site" && state.flow === "register" ? "pastSites" : field
  const slots = { ...state.slots }
  delete slots[target]
  let next: DialogState = { ...state, slots, attempts: { ...state.attempts, [target]: 0 } }
  if (target === "names") next = { ...next, people: [], unknownQueue: [] }
  if (target === "site") {
    // Names belong to a site: a different site means hearing them again.
    delete next.slots.names
    next = { ...next, people: [], unknownQueue: [] }
  }
  return out({ ...next, step: "ask", field: target }, [reply(say(state.lang, P(state).ask[target]), { kind: "prompt", field: target })])
}

function onUnderstood(state: DialogState, result: NluResult, ctx: VoiceContext, open: boolean): Output {
  const p = P(state)
  if (result.noise) return fail(state, ctx, true)
  const withTranscript = result.transcript ? { ...state, transcripts: [...state.transcripts, result.transcript] } : state

  if (result.command === "cancel") return goHome(state, p.cancelled)
  if (result.command === "repeat" && state.lastReplies.length) return out(state, state.lastReplies)
  if (result.command === "help" && state.step === "home") return out(state, [reply(p.home[ctx.role], { kind: "prompt" })])

  const strongIntent = asFlow(result.intent && result.intent.confidence >= 0.9 ? result.intent.value : null, ctx)

  switch (state.step) {
    case "home": {
      const intent = asFlow(result.intent && result.intent.confidence >= CONFIDENCE_THRESHOLD ? result.intent.value : null, ctx)
      if (!intent) return fail(state, ctx, false)
      const started = startFlow(state, intent, ctx)
      // The same sentence may already carry the details ("do hafte se paisa nahi mila"):
      // ask the server to read it again for this flow's fields.
      const flow = started.state.flow
      const needsFields = flow === "register" || flow === "attendance" || flow === "complaint" || flow === "workday"
      if (needsFields && result.transcript) {
        return { ...started, state: { ...started.state, transcripts: [result.transcript] }, replies: [], effects: [...started.effects, { kind: "reparse", text: result.transcript, flow }] }
      }
      return started
    }

    case "ask": {
      const { state: filled, filled: got } = applyFields(withTranscript, result.fields, ctx)
      if (open) return advance(filled, ctx) // re-read of the opening sentence: take what's there, then ask
      if (got.includes(state.field!)) return advance({ ...filled, attempts: { ...filled.attempts, [state.field!]: 0 } }, ctx)
      // Changed their mind mid-way ("nahi, hazri lagani hai").
      if (strongIntent && strongIntent !== state.flow && !got.length && !state.parent) return startFlow(state, strongIntent, ctx)
      return fail(got.length ? filled : state, ctx, false)
    }

    case "confirm": {
      if (result.correction) return onCorrection(withTranscript, result.correction, ctx)
      if (result.yes !== null) return onYesNo(withTranscript, result.yes, ctx)
      return fail(state, ctx, false)
    }

    case "whichField": {
      if (result.correction) return onCorrection(withTranscript, result.correction, ctx)
      if (result.yes === true) return onYesNo({ ...withTranscript, step: "confirm" }, true, ctx) // "no, it's right"
      return fail(state, ctx, false)
    }

    case "unknownName":
    case "scheme": {
      if (result.yes !== null) return onYesNo(withTranscript, result.yes, ctx)
      if (state.step === "scheme" && strongIntent) return startFlow(state, strongIntent, ctx)
      return fail(state, ctx, false)
    }

    default:
      return out(state, [])
  }
}
