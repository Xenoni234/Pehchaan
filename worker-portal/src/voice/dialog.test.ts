// Run: npm test  (Node's built-in runner with type stripping; no extra dependencies)
// Drives the dialog with real sentences through the server's language module (web/src/lib/voice),
// so these are end-to-end tests of each voice flow minus the microphone and the network.
import { test } from "node:test"
import assert from "node:assert/strict"
// @ts-expect-error: plain JS module from the web app, used here only in tests
import { understand } from "../../../web/src/lib/voice/nlu.js"
import { initialState, step, expectation, isFallback, type DialogState, type DialogEvent, type Output, type VoiceContext, type Effect } from "./dialog.ts"
import { PROMPTS, LANGS, type Lang } from "./prompts.ts"

const TODAY = "2026-11-30"
const NOW = new Date("2026-11-30T10:00:00+05:30")

const contractor: VoiceContext = {
  role: "CONTRACTOR",
  name: "Manish",
  sites: [
    { id: "s1", name: "Lodha Palava", dailyWage: 700, workers: [
      { id: "e1", workerId: "w1", name: "Ramesh Kumar", dailyWage: 700 },
      { id: "e2", workerId: "w2", name: "Suresh Yadav", dailyWage: 700 },
      { id: "e3", workerId: "w3", name: "Mahesh Patil", dailyWage: 700 },
    ] },
    { id: "s2", name: "Godrej Hills", dailyWage: 650, workers: [] },
  ],
}
const worker: VoiceContext = {
  role: "WORKER",
  name: "Ramesh Kumar",
  pehchaanId: "PEH-MH-7K29Q4",
  employments: [{ id: "m1", label: "Lodha Palava · Manish Builders", siteName: "Lodha Palava", contractorName: "Manish Builders", active: true }],
}

/** A conversation: say things, see replies and effects. */
class Talk {
  state: DialogState
  last!: Output
  effects: Effect[] = []
  ctx: VoiceContext
  constructor(ctx: VoiceContext, lang: Lang = "hi") {
    this.ctx = ctx
    this.state = initialState(lang, TODAY)
  }
  send(event: DialogEvent) {
    this.last = step(this.state, event, this.ctx)
    this.state = this.last.state
    this.effects.push(...this.last.effects)
    // Run a "reparse" the way the page does: the same sentence, read for the new flow's fields.
    for (const e of this.last.effects) {
      if (e.kind === "reparse") this.send({ type: "nlu", result: this.parse(e.text, { flow: e.flow, expect: null }), open: true })
    }
    return this
  }
  parse(text: string, override?: { flow: string | null; expect: string | null }) {
    const exp = expectation(this.state)
    const site = this.ctx.sites?.find((s) => s.id === exp.siteId)
    return understand(text, {
      flow: override ? override.flow : exp.flow,
      expect: override ? override.expect : exp.expect,
      now: NOW,
      context: {
        sites: this.ctx.sites?.map((s) => ({ id: s.id, name: s.name })) ?? [],
        workers: site?.workers ?? [],
        employments: this.ctx.employments ?? [],
      },
    })
  }
  say(text: string) {
    return this.send({ type: "nlu", result: this.parse(text) })
  }
  get text() {
    return this.last.replies.map((r) => r.text).join(" / ")
  }
  get saves() {
    return this.effects.filter((e): e is Extract<Effect, { kind: "save" }> => e.kind === "save")
  }
}

test("enrolment: name, trade, past sites, phone, read-back, single-field correction, haan", () => {
  const t = new Talk(contractor)
  t.say("नया मजदूर रजिस्टर करना है")
  assert.equal(t.state.field, "name")
  assert.equal(t.text, PROMPTS.hi.ask.name)
  t.say("मेरा नाम रमेश कुमार है")
  assert.equal(t.state.field, "trade")
  t.say("मिस्त्री")
  assert.equal(t.state.field, "pastSites")
  t.say("लोढा और गोदरेज साइट पर काम किया")
  assert.equal(t.state.field, "phone")
  t.say("नौ आठ सात छह पाँच चार तीन दो एक शून्य")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /रमेश कुमार, मिस्त्री, फ़ोन 98765 43210। सही है तो हाँ बोलिए।/)
  assert.equal(t.last.replies[0].card.kind, "readback")

  // "naam galat hai": only the name is asked again, then straight back to the read-back.
  t.say("नहीं, नाम गलत है")
  assert.equal(t.state.step, "ask")
  assert.equal(t.state.field, "name")
  t.say("सुरेश कुमार")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /^सुरेश कुमार, मिस्त्री/)

  t.say("हाँ")
  assert.equal(t.saves.length, 1)
  const save = t.saves[0]
  assert.equal(save.flow, "register")
  assert.deepEqual(
    { name: save.payload.name, trade: save.payload.trade, pastSites: save.payload.pastSites, phone: save.payload.phone },
    { name: "Suresh Kumar", trade: "Mason", pastSites: ["Lodha", "Godarej"], phone: "9876543210" },
  )
  assert.match(String(save.payload.transcript), /रमेश कुमार/)

  t.send({ type: "saved", flow: "register", result: { pehchaanId: "PEH-MH-ABC234", name: "Suresh Kumar" } })
  assert.ok(t.last.effects.some((e) => e.kind === "chime"), "confirmation sound on save")
  assert.equal(t.last.replies[0].card.kind, "saved")
  assert.equal(t.state.step, "home")
})

test("low confidence: asks only the missing field, never guesses; buttons after three failures", () => {
  const t = new Talk(contractor)
  t.send({ type: "start", flow: "register" })
  t.say("वो जो कल आया था उसका भाई का दोस्त") // not confidently a name
  assert.equal(t.state.field, "name")
  assert.equal(t.text, PROMPTS.hi.askAgain.name)
  assert.equal(t.state.slots.name, undefined)
  assert.equal(isFallback(t.state), false)
  t.send({ type: "noise" })
  assert.equal(t.text, "आवाज़ साफ़ नहीं आई, फ़ोन मुँह के पास लाकर दोबारा बोलिए।")
  t.send({ type: "noise" })
  assert.equal(isFallback(t.state), true, "third failure switches to buttons")
  assert.match(t.text, /नीचे बटन से भरिए/)
  t.send({ type: "input", field: "name", value: "Raju" })
  assert.equal(t.state.field, "trade")
  assert.equal(isFallback(t.state), false, "the next field starts with voice again")
})

test("phone: partial number is asked again; 'phone nahi hai' is accepted", () => {
  const t = new Talk(contractor)
  t.send({ type: "start", flow: "register" })
  t.say("रमेश")
  t.say("मिस्त्री")
  t.say("कहीं नहीं")
  t.say("नौ आठ सात")
  assert.equal(t.state.field, "phone")
  assert.equal(t.text, PROMPTS.hi.askAgain.phone)
  t.say("फोन नहीं है")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /फ़ोन नहीं/)
})

test("attendance by voice in one sentence, with name matching and an unknown name enrolled on the spot", () => {
  const t = new Talk(contractor)
  t.say("हाज़िरी लगानी है, लोढा साइट पर आज बारह लोग आए, आठ सौ रुपये")
  assert.equal(t.state.slots.site?.value, "s1")
  assert.equal(t.state.slots.date?.value, TODAY)
  assert.equal(t.state.slots.count?.value, 12)
  assert.equal(t.state.slots.wage?.value, 800)
  assert.equal(t.state.field, "names")

  t.say("रमेश सुरेश और गणेश आए")
  assert.equal(t.state.step, "unknownName")
  assert.equal(t.text, "गणेश नया है? रजिस्टर करें?")
  t.say("हाँ")
  assert.equal(t.state.flow, "register")
  assert.equal(t.state.field, "trade")
  assert.equal(t.text, "गणेश को रजिस्टर करते हैं। क्या काम करते हैं?")
  t.say("मज़दूर")
  t.say("कहीं नहीं")
  t.say("फोन नहीं है")
  assert.equal(t.state.step, "confirm")
  t.say("हाँ")
  const enrol = t.saves.at(-1)!
  assert.equal(enrol.flow, "register")
  assert.equal(enrol.payload.worksiteId, "s1")
  assert.equal(enrol.payload.dailyWage, 800)

  t.send({ type: "saved", flow: "register", result: { pehchaanId: "PEH-MH-NEW222", employmentId: "e9", name: "Ganesh" } })
  assert.equal(t.state.flow, "attendance", "back to the sheet")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /लोढा|Lodha/)
  assert.match(t.last.replies.at(-1)!.text, /12 लोग, 3 नाम, 800 रुपये। सही\? हाँ बोलिए।/)
  const rb = t.last.replies.at(-1)!.card
  assert.equal(rb.kind === "readback" && rb.note, "12 लोग बोले, 3 नाम मिले।")

  t.say("मजदूरी गलत है")
  assert.equal(t.state.field, "wage")
  t.say("साढ़े आठ सौ")
  assert.equal(t.state.step, "confirm")
  t.say("हाँ")
  const sheet = t.saves.at(-1)!
  assert.equal(sheet.flow, "attendance")
  assert.deepEqual(
    { site: sheet.payload.worksiteId, date: sheet.payload.date, count: sheet.payload.workerCount, wage: sheet.payload.dailyWage, ids: sheet.payload.employmentIds },
    { site: "s1", date: TODAY, count: 12, wage: 850, ids: ["e1", "e2", "e9"] },
  )
  t.send({ type: "saved", flow: "attendance", result: { marked: 3, alreadyMarked: 0 } })
  assert.equal(t.text, "3 लोगों की हाज़िरी सेव हो गई। और क्या करना है?")
})

test("attendance: declining an unknown name drops it; 'sab aaye' marks everyone", () => {
  const t = new Talk(contractor)
  t.send({ type: "start", flow: "attendance" })
  t.say("लोढा")
  t.say("कल")
  t.say("चार")
  t.say("सब आए")
  assert.deepEqual(t.state.people.map((p) => p.id), ["e1", "e2", "e3"])
  t.say("सात सौ")
  assert.equal(t.state.step, "confirm")

  const t2 = new Talk(contractor)
  t2.send({ type: "start", flow: "attendance" })
  t2.say("लोढा")
  t2.say("आज")
  t2.say("दो")
  t2.say("रमेश और गणेश")
  t2.say("नहीं")
  assert.equal(t2.state.field, "wage")
  assert.deepEqual(t2.state.people.map((p) => p.id), ["e1"])
})

test("offline: a worker enrolled offline is attached to the attendance sheet when it syncs", () => {
  const t = new Talk(contractor)
  t.send({ type: "start", flow: "attendance" })
  t.say("लोढा")
  t.say("आज")
  t.say("दो")
  t.say("रमेश और गणेश")
  t.say("हाँ")
  t.say("मिस्त्री")
  t.say("कहीं नहीं")
  t.say("फोन नहीं है")
  t.say("हाँ")
  const enrol = t.saves.at(-1)!
  t.send({ type: "queued", flow: "register", clientRef: enrol.clientRef })
  assert.equal(t.last.replies[0].text, "इंटरनेट नहीं है, बाद में सेव होगा। और क्या करना है?")
  assert.equal(t.state.flow, "attendance")
  t.say("आठ सौ")
  t.say("हाँ")
  const sheet = t.saves.at(-1)!
  assert.deepEqual(sheet.payload.employmentIds, ["e1"])
  assert.deepEqual(sheet.payload.employmentRefs, [enrol.clientRef])
})

test("wage complaint in Bhojpuri becomes a ticket with a spoken reference", () => {
  const t = new Talk(worker, "bho")
  t.say("हमरा आठ सौ रुपया ना मिलल दू हफ्ता से")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /800 रुपया, 14 दिन से/)
  t.say("हँ")
  const save = t.saves.at(-1)!
  assert.deepEqual({ amount: save.payload.amount, days: save.payload.pendingDays, emp: save.payload.employmentId }, { amount: 800, days: 14, emp: "m1" })
  t.send({ type: "saved", flow: "complaint", result: { reference: "PC-482913" } })
  assert.equal(t.text, "शिकायत नंबर पी सी 482 913 दर्ज भइल। अउर का करे के बा?")
  assert.ok(t.last.effects.some((e) => e.kind === "chime"))
})

test("complaint in Marathi asks only for what is missing", () => {
  const t = new Talk(worker, "mr")
  t.say("मला दोन आठवड्यांपासून पैसे मिळाले नाहीत")
  assert.equal(t.state.field, "amount")
  t.say("आठशे रुपये")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /800 रुपये, 14 दिवसांपासून/)
})

test("worker logs their own day by voice; it goes to the contractor for approval", () => {
  const t = new Talk(worker)
  t.say("आज लोढा साइट पर काम किया")
  assert.equal(t.state.flow, "workday")
  assert.equal(t.state.step, "confirm")
  assert.match(t.text, /Lodha Palava, आज काम किया। ठेकेदार को भेजें\? हाँ बोलिए।/)
  t.say("हाँ")
  const save = t.saves.at(-1)!
  assert.deepEqual({ flow: save.flow, emp: save.payload.employmentId, date: save.payload.date }, { flow: "workday", emp: "m1", date: TODAY })
  t.send({ type: "saved", flow: "workday", result: { attendanceId: "a1", alreadyMarked: false } })
  assert.equal(t.text, (PROMPTS.hi.saved.workday as () => string)())
  assert.equal(t.state.step, "home")

  // "Hazri lagani hai" from a worker is the same flow; the date is asked when it wasn't said.
  const h = new Talk(worker, "mr")
  h.say("हजेरी लावायची आहे")
  assert.equal(h.state.flow, "workday")
  assert.equal(h.state.field, "date")
  h.say("काल")
  assert.equal(h.state.step, "confirm")
  h.say("तारीख चुकीची आहे")
  assert.equal(h.state.field, "date")

  // Not on any site: nothing to log against, so the worker is sent to GPS attendance.
  const none = new Talk({ ...worker, employments: [] })
  none.say("आज काम किया")
  assert.equal(none.text, PROMPTS.hi.workerAttendance)
})

test("my record and scheme help", () => {
  const t = new Talk(worker)
  t.say("मेरा रिकॉर्ड दिखाओ")
  assert.deepEqual(t.last.effects, [{ kind: "load", what: "record" }])
  t.send({ type: "loaded", what: "record", data: { name: "Ramesh", pehchaanId: "PEH-MH-1", verificationStatus: "VERIFIED", daysThisMonth: 18, earnedThisMonth: 14400, daysLast12Months: 64, paidTotal: 40000, pendingTotal: 3200, currentSite: null, openComplaints: [] } })
  assert.equal(t.text, "इस महीने 18 दिन, 14,400 रुपये कमाए, 3,200 बाकी। और कुछ?")

  t.say("BOCW योजना बताओ")
  const bocw = { daysWorked: 64, requiredDays: 90, remainingDays: 26, eligible: false, details: "", name: "BOCW" }
  t.send({ type: "loaded", what: "schemes", data: { bocw, pmsby: { details: "", name: "" }, ayushman: { details: "", name: "" } } })
  assert.equal(t.text, "BOCW के लिए 64 दिन हुए, 26 और चाहिए। PMSBY सुनना है?")
  t.say("हाँ")
  assert.equal(t.text, PROMPTS.hi.pmsby)
  t.say("हाँ")
  assert.equal(t.text, PROMPTS.hi.ayushman)
  assert.equal(t.state.step, "home")
})

test("role rules and commands", () => {
  const w = new Talk(worker)
  w.say("नया मजदूर रजिस्टर करना है")
  assert.equal(w.text, PROMPTS.hi.workerRegistered)
  const c = new Talk(contractor)
  c.say("मेरा रिकॉर्ड दिखाओ")
  assert.equal(c.text, PROMPTS.hi.contractorOnlyWorker)
  c.send({ type: "start", flow: "register" })
  c.say("रुको, बंद करो")
  assert.equal(c.state.step, "home")
  c.say("हम्म")
  assert.equal(c.text, PROMPTS.hi.notUnderstood.CONTRACTOR)
})

test("phone number already registered asks for another number", () => {
  const t = new Talk(contractor)
  t.send({ type: "start", flow: "register" })
  t.say("रमेश")
  t.say("मिस्त्री")
  t.say("कहीं नहीं")
  t.say("98765 43210")
  t.say("हाँ")
  t.send({ type: "saveFailed", code: "phone_taken" })
  assert.equal(t.state.field, "phone")
  assert.equal(t.text, PROMPTS.hi.phoneTaken)
})

test("every spoken reply is under 15 words and ends with the next step", () => {
  const params = { name: "रमेश कुमार", trade: "बिजली मिस्त्री", phone: "98765 43210", site: "लोढा पलावा", date: "15 तारीख", count: 12, names: 10, wage: "1,250", what: "1,500 रुपये, 14 दिन से, लोढा पलावा", ref: "पी सी 482 913", days: 64, earned: "14,400", pending: "3,200", remaining: 26 }
  const texts: [string, string][] = []
  const walk = (prefix: string, v: unknown) => {
    if (typeof v === "string") texts.push([prefix, v])
    else if (typeof v === "function") texts.push([prefix, (v as (p: typeof params) => string)(params)])
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(`${prefix}.${k}`, x)
  }
  for (const [lang, cat] of Object.entries(PROMPTS)) walk(lang, cat)
  for (const l of LANGS) texts.push([`label.${l.id}`, l.spokenLabel])
  for (const [where, text] of texts) {
    const words = text.split(/\s+/).filter(Boolean).length
    assert.ok(words < 15, `${where}: ${words} words: ${text}`)
    assert.match(text, /[?।]$/, `${where} should end with a question or an instruction: ${text}`)
  }
})
