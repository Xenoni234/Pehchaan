import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../auth/AuthProvider"
import { Icon } from "../components/AppUI"
import { Recorder, type MicError } from "./audio.ts"
import { chime, micCue, prefetch, speak, stopSpeaking } from "./speech.ts"
import { sendSave, voiceApi, VoiceApiError } from "./api.ts"
import { enqueue, failedItems, dismissFailed, pendingItems, resolveRefs, subscribe, syncOutbox } from "./outbox.ts"
import {
  expectation, initialState, isFallback, step,
  type DialogEvent, type DialogState, type Effect, type NluResult, type Reply, type VoiceContext,
} from "./dialog.ts"
import { LANGS, PROMPTS, UI, say as fillPrompt, type Field, type Lang } from "./prompts.ts"
import { FallbackInput, LanguagePicker, MicButton, ReplyCard, type FallbackAction, type FeedItem, type MicStatus } from "./VoiceParts"
import "./voice.css"

// The voice assistant page (worker and contractor). Flow of one turn:
//   hold mic → record (live transcript every 1.5 s, 10 s max) → release → server transcribes and
//   understands → dialog decides → reply is spoken and shown as a card → (maybe) save.

const LANG_KEY = "pehchaan.voice.lang"
const CONSENT_KEY = "pehchaan.voice.consent"
const CONTEXT_KEY = "pehchaan.voice.context"
const PARTIAL_EVERY_MS = 1500

const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode: preferences last for this visit only */
  }
}

const EMPTY_RESULT = (transcript: string): NluResult => ({ transcript, noise: false, intent: null, yes: null, correction: null, command: null, fields: {} })

export default function VoiceAssistant() {
  const navigate = useNavigate()
  const { role, session } = useAuth()
  const userId = session?.user.id ?? "anon"
  const portalRole = role === "CONTRACTOR" ? "CONTRACTOR" : "WORKER"

  const [lang, setLang] = useState<Lang | null>(() => load<Lang | null>(LANG_KEY, null))
  const [consent, setConsent] = useState<Record<string, boolean>>(() => load(CONSENT_KEY, {}))
  const consentKey = `${userId}:${lang}`
  const consented = lang ? consent[consentKey] : undefined

  const [ctx, setCtx] = useState<VoiceContext>(() => load(`${CONTEXT_KEY}.${userId}`, { role: portalRole } as VoiceContext))
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx

  const [dialog, setDialog] = useState<DialogState>(() => initialState(lang ?? "hi", todayInIndia()))
  const dialogRef = useRef(dialog)
  // When the current flow started: how long a save took, for the pilot metrics.
  const flowStartedAt = useRef<number | null>(null)
  useEffect(() => {
    if (!dialog.flow) flowStartedAt.current = null
    else if (flowStartedAt.current === null) flowStartedAt.current = Date.now()
  }, [dialog.flow])
  const [feed, setFeed] = useState<FeedItem[]>([])
  const feedId = useRef(0)

  const [status, setStatus] = useState<MicStatus>("idle")
  const [level, setLevel] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [partial, setPartial] = useState("")
  const [micBlocked, setMicBlocked] = useState<MicError | null>(null)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [pending, setPending] = useState(() => pendingItems().length)
  const [failed, setFailed] = useState(() => failedItems())

  const recorder = useRef<Recorder | null>(null)
  const partialTimer = useRef(0)
  const elapsedTimer = useRef(0)
  const partialAbort = useRef<AbortController | null>(null)
  const speakQueue = useRef<Promise<void>>(Promise.resolve())
  const feedEnd = useRef<HTMLDivElement>(null)

  // ---- context (sites, workers, assignments): cached for the buttons fallback offline ----
  useEffect(() => {
    voiceApi
      .context()
      .then((c) => {
        setCtx(c)
        store(`${CONTEXT_KEY}.${userId}`, c)
      })
      .catch(() => {})
  }, [userId])

  // ---- connectivity and the offline queue ----
  useEffect(() => {
    const refresh = () => {
      setPending(pendingItems().length)
      setFailed(failedItems())
    }
    const unsubscribe = subscribe(refresh)
    const goOnline = () => {
      setOnline(true)
      void syncNow()
    }
    const goOffline = () => setOnline(false)
    window.addEventListener("online", goOnline)
    window.addEventListener("offline", goOffline)
    const timer = window.setInterval(() => navigator.onLine && pendingItems().length && void syncNow(), 30000)
    if (navigator.onLine && pendingItems().length) void syncNow()
    return () => {
      unsubscribe()
      window.removeEventListener("online", goOnline)
      window.removeEventListener("offline", goOffline)
      window.clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  useEffect(() => {
    feedEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [feed, partial])

  // Stop everything when leaving the page.
  useEffect(() => () => {
    recorder.current?.cancel()
    stopSpeaking()
    window.clearInterval(partialTimer.current)
    window.clearInterval(elapsedTimer.current)
  }, [])

  // ---- speaking ----
  const say = useCallback((text: string, l: Lang) => {
    speakQueue.current = speakQueue.current.then(async () => {
      setStatus((s) => (s === "listening" ? s : "speaking"))
      await speak(text, l)
      setStatus((s) => (s === "speaking" ? "idle" : s))
    })
    return speakQueue.current
  }, [])

  const show = useCallback((items: Omit<FeedItem, "id">[]) => {
    setFeed((f) => [...f, ...items.map((i) => ({ ...i, id: ++feedId.current }))].slice(-40))
  }, [])

  const replyOut = useCallback((replies: Reply[], l: Lang, withChime = false) => {
    if (!replies.length) return
    show(replies.map((r) => ({ who: "assistant" as const, text: r.text, card: r.card })))
    if (withChime) speakQueue.current = speakQueue.current.then(() => chime())
    for (const r of replies) void say(r.text, l)
  }, [say, show])

  // ---- the dialog ----
  const dispatch = useCallback((event: DialogEvent) => {
    const out = step(dialogRef.current, event, ctxRef.current)
    dialogRef.current = out.state
    setDialog(out.state)
    const withChime = out.effects.some((e) => e.kind === "chime")
    replyOut(out.replies, out.state.lang, withChime)
    for (const effect of out.effects) void runEffect(effect, out.state)
    // Likely next prompts: fetch now so they play instantly (and offline later).
    const p = PROMPTS[out.state.lang]
    if (out.state.step === "ask" && out.state.field) prefetch([fillPrompt(out.state.lang, p.askAgain[out.state.field]), p.noise], out.state.lang)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replyOut])

  async function runEffect(effect: Effect, state: DialogState) {
    if (effect.kind === "reparse") {
      try {
        const result = await voiceApi.understand({ text: effect.text, lang: state.lang, flow: effect.flow, expect: null })
        dispatch({ type: "nlu", result, open: true })
      } catch {
        dispatch({ type: "nlu", result: EMPTY_RESULT(effect.text), open: true })
      }
      return
    }
    if (effect.kind === "load") {
      try {
        if (effect.what === "record") dispatch({ type: "loaded", what: "record", data: await voiceApi.record() })
        else dispatch({ type: "loaded", what: "schemes", data: await voiceApi.schemes() })
      } catch {
        dispatch({ type: "loadFailed" })
      }
      return
    }
    if (effect.kind === "save") {
      let payload: Record<string, unknown> | null = effect.payload
      if (effect.flow === "attendance") payload = resolveRefs(effect.payload)
      // Offline, or depends on a worker still waiting in the queue: queue it.
      if (!navigator.onLine || !payload || pendingItems().length) {
        enqueue(effect.flow, effect.payload, effect.clientRef)
        dispatch({ type: "queued", flow: effect.flow, clientRef: effect.clientRef })
        if (navigator.onLine) void syncNow()
        return
      }
      try {
        const result = await sendSave(effect.flow, payload)
        dispatch({ type: "saved", flow: effect.flow, result })
        if (!result.duplicate && !result.alreadyMarked) {
          const durationMs = flowStartedAt.current ? Date.now() - flowStartedAt.current : 0
          voiceApi.saveStats({ flow: effect.flow, lang: dialogRef.current.lang, durationMs, retries: Number(effect.payload.retries ?? 0) }).catch(() => {})
        }
        if (effect.flow === "register" && result.employmentId) {
          // A worker added from an attendance sheet: refresh the site's list for name matching.
          voiceApi.context().then((c) => {
            setCtx(c)
            store(`${CONTEXT_KEY}.${userId}`, c)
          }).catch(() => {})
        }
      } catch (err) {
        if (err instanceof VoiceApiError && (err.offline || err.status >= 500)) {
          enqueue(effect.flow, effect.payload, effect.clientRef)
          dispatch({ type: "queued", flow: effect.flow, clientRef: effect.clientRef })
        } else {
          dispatch({ type: "saveFailed", code: err instanceof VoiceApiError ? err.code : undefined })
        }
      }
    }
  }

  async function syncNow() {
    const { synced } = await syncOutbox()
    const l = dialogRef.current.lang
    if (synced > 0) {
      const text = fillPrompt(l, PROMPTS[l].synced, { count: synced })
      replyOut([{ text, card: { kind: "info" } }], l, true)
    }
  }

  // ---- starting: language → consent → greeting ----
  const chooseLanguage = (l: Lang) => {
    stopSpeaking()
    setLang(l)
    store(LANG_KEY, l)
    const fresh = initialState(l, todayInIndia())
    dialogRef.current = fresh
    setDialog(fresh)
    setFeed([])
    if (!consent[`${userId}:${l}`]) void say(PROMPTS[l].consent, l)
    else greet(l)
  }

  const greet = (l: Lang) => {
    const text = PROMPTS[l].home[portalRole]
    dialogRef.current = { ...dialogRef.current, lastReplies: [{ text, card: { kind: "prompt" } }] }
    replyOut([{ text, card: { kind: "prompt" } }], l)
  }

  const answerConsent = (agree: boolean) => {
    if (!lang) return
    const next = { ...consent, [consentKey]: agree }
    setConsent(next)
    store(CONSENT_KEY, next)
    stopSpeaking()
    if (agree) {
      voiceApi.consent(lang).catch(() => {}) // recorded server-side when online
      greet(lang)
    } else {
      replyOut([{ text: PROMPTS[lang].consentDeclined, card: { kind: "info" } }], lang)
    }
  }

  // Say the language labels when the first screen opens (if the browser allows sound yet).
  const hearAll = useCallback(async () => {
    for (const l of LANGS) await speak(l.spokenLabel, l.id)
  }, [])
  useEffect(() => {
    if (!lang) void hearAll()
  }, [lang, hearAll])

  // ---- the microphone ----
  const startListening = async () => {
    if (!lang || !consented || status === "listening") return
    stopSpeaking()
    speakQueue.current = Promise.resolve()
    if (!navigator.onLine) {
      dispatch({ type: "micUnavailable", reason: "offline" })
      return
    }
    const rec = new Recorder()
    recorder.current = rec
    rec.onLevel = setLevel
    rec.onLimit = () => void stopListening()
    try {
      await rec.start()
    } catch (err) {
      recorder.current = null
      setMicBlocked(err as MicError)
      dispatch({ type: "micUnavailable", reason: "denied" })
      return
    }
    micCue("open")
    setPartial("")
    setStatus("listening")
    setElapsed(0)
    elapsedTimer.current = window.setInterval(() => setElapsed(rec.elapsedMs), 100)
    let inFlight = false
    partialTimer.current = window.setInterval(async () => {
      if (inFlight || recorder.current !== rec) return
      const snap = rec.snapshot()
      if (!snap) return
      inFlight = true
      partialAbort.current = new AbortController()
      try {
        const { transcript } = await voiceApi.partial(snap, lang, partialAbort.current.signal)
        if (recorder.current === rec && transcript) setPartial(transcript)
      } catch {
        /* live transcript is best-effort */
      } finally {
        inFlight = false
      }
    }, PARTIAL_EVERY_MS)
  }

  const stopListening = async () => {
    const rec = recorder.current
    if (!rec || !lang) return
    recorder.current = null
    window.clearInterval(partialTimer.current)
    window.clearInterval(elapsedTimer.current)
    partialAbort.current?.abort()
    micCue("close")
    const take = await rec.stop()
    if (take.silent || take.durationMs < 300) {
      setStatus("idle")
      setPartial("")
      dispatch({ type: "noise" })
      return
    }
    setStatus("thinking")
    const exp = expectation(dialogRef.current)
    try {
      const result = await voiceApi.understand({ audio: take.wav, lang, flow: exp.flow, expect: exp.expect, siteId: exp.siteId })
      setPartial("")
      if (result.transcript) show([{ who: "you", text: result.transcript }])
      setStatus("idle")
      dispatch({ type: "nlu", result })
    } catch (err) {
      setPartial("")
      setStatus("idle")
      if (err instanceof VoiceApiError && err.offline) dispatch({ type: "micUnavailable", reason: "offline" })
      else dispatch({ type: "noise" })
    }
    // The recording is not kept: `take` goes out of scope here.
  }

  // ---- fallback buttons ----
  const onFallback = (a: FallbackAction) => {
    stopSpeaking()
    if (a.type === "start") dispatch({ type: "start", flow: a.flow })
    else if (a.type === "answer") dispatch({ type: "answer", yes: a.yes })
    else if (a.type === "correct") dispatch({ type: "correct", field: a.field })
    else dispatch({ type: "input", field: a.field, value: a.value })
  }

  const correctionFields = useMemo<Field[]>(() => {
    if (dialog.flow === "register") return ["name", "trade", "pastSites", "phone"]
    if (dialog.flow === "attendance") return ["site", "date", "count", "names", "wage"]
    if (dialog.flow === "complaint") return (ctx.employments?.length ?? 0) > 1 ? ["amount", "days", "employment"] : ["amount", "days"]
    if (dialog.flow === "workday") return (ctx.employments?.filter((e) => e.active).length ?? 0) > 1 ? ["employment", "date"] : ["date"]
    return []
  }, [dialog.flow, ctx.employments])

  // ---------------------------------------------------------------- render
  if (!lang) {
    return (
      <div className="voice-page">
        <LanguagePicker onPick={chooseLanguage} onHear={(l) => void speak(LANGS.find((x) => x.id === l)!.spokenLabel, l)} onHearAll={() => void hearAll()} />
      </div>
    )
  }

  const ui = UI[lang]
  const p = PROMPTS[lang]
  const voiceOff = consented === false || micBlocked !== null
  const showFallback = voiceOff || !online || isFallback(dialog)
  const intents = portalRole === "CONTRACTOR" ? (["register", "attendance"] as const) : (["workday", "complaint", "schemes", "record"] as const)

  return (
    <div className="voice-page">
      <header className="voice-head">
        <div>
          <span className="eyebrow">PEHCHAAN</span>
          <h1>{ui.title}</h1>
        </div>
        <div className="voice-head-actions">
          {!online && <span className="voice-pill warn">{ui.offline}</span>}
          {pending > 0 && (
            <button type="button" className="voice-pill" onClick={() => void syncNow()} disabled={!online}>
              ⏳ {pending} {ui.pendingSync}
            </button>
          )}
          <button type="button" className="voice-pill" onClick={() => { stopSpeaking(); setLang(null) }}>
            <Icon name="globe" size={14} /> {LANGS.find((l) => l.id === lang)!.label}
          </button>
        </div>
      </header>

      {failed.map((f) => (
        <div key={f.clientRef} className="voice-failed" role="alert">
          <span>⚠ {f.error}</span>
          <button type="button" className="icon-button" aria-label="Dismiss" onClick={() => dismissFailed(f.clientRef)}><Icon name="close" size={14} /></button>
        </div>
      ))}

      {consented === undefined ? (
        <section className="voice-consent">
          <p className="voice-said big">{p.consent}</p>
          <ul>
            <li>🎙️ {ui.privacy}</li>
          </ul>
          <div className="voice-choices two">
            <button type="button" className="voice-choice yes" onClick={() => answerConsent(true)}>✔ {ui.agree}</button>
            <button type="button" className="voice-choice no" onClick={() => answerConsent(false)}>✕ {ui.disagree}</button>
          </div>
          <button type="button" className="voice-hear-all" onClick={() => void say(p.consent, lang)}>🔊 {ui.listen}</button>
        </section>
      ) : (
        <>
          <section className="voice-feed" aria-live="polite">
            {feed.map((item) => (
              <ReplyCard key={item.id} item={item} lang={lang} onReplay={() => { stopSpeaking(); void speak(item.text, lang) }} onLink={(to) => navigate(to)} />
            ))}
            {partial && (
              <div className="voice-turn you live">
                <small>{ui.listening}</small>
                <p>{partial}</p>
              </div>
            )}
            <div ref={feedEnd} />
          </section>

          <section className="voice-controls">
            {dialog.step === "home" && (
              <div className="voice-intents">
                {intents.map((f) => (
                  <button key={f} type="button" className="voice-choice" onClick={() => onFallback({ type: "start", flow: f })}>{ui[f]}</button>
                ))}
              </div>
            )}
            {showFallback && dialog.step !== "home" && (
              // The question being answered, above the buttons (the feed may have scrolled away).
              <p className="voice-current">
                {dialog.step === "ask" && dialog.field ? fillPrompt(lang, p.ask[dialog.field]) : dialog.lastReplies.at(-1)?.text}
              </p>
            )}
            {showFallback && (
              <FallbackInput state={dialog} ctx={ctx} lang={lang} onAction={onFallback} fieldsForCorrection={correctionFields} />
            )}
            {!voiceOff && (
              <MicButton
                status={status}
                level={level}
                elapsedMs={elapsed}
                lang={lang}
                compact={showFallback && dialog.step !== "home"}
                disabled={!online || status === "thinking"}
                onStart={() => void startListening()}
                onStop={() => void stopListening()}
              />
            )}
            {dialog.step !== "home" && (
              <button type="button" className="voice-cancel" onClick={() => dispatch({ type: "cancel" })}>{ui.cancel}</button>
            )}
            <p className="voice-privacy">🔒 {ui.privacy}</p>
          </section>
        </>
      )}
    </div>
  )
}
