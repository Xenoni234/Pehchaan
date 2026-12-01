import { useState, type ReactNode } from "react"
import { Icon } from "../components/AppUI"
import { MAX_SECONDS } from "./audio.ts"
import { FIELD_LABELS, LANGS, SCHEME_DETAILS, TRADES, tradeName, UI, type Field, type Lang } from "./prompts.ts"
import type { Card, DialogState, VoiceContext } from "./dialog.ts"

export type MicStatus = "idle" | "listening" | "thinking" | "speaking"

// ---------------------------------------------------------------- mic

/** Hold-to-talk button with the 10-second countdown ring and a live level meter. */
export function MicButton({
  status, level, elapsedMs, disabled, lang, onStart, onStop, compact,
}: {
  status: MicStatus
  level: number
  elapsedMs: number
  disabled?: boolean
  compact?: boolean
  lang: Lang
  onStart: () => void
  onStop: () => void
}) {
  const ui = UI[lang]
  const listening = status === "listening"
  const remaining = Math.max(0, MAX_SECONDS - elapsedMs / 1000)
  const circumference = 2 * Math.PI * 70
  const progress = listening ? Math.min(1, elapsedMs / (MAX_SECONDS * 1000)) : 0
  const label = listening ? ui.listening : status === "thinking" ? ui.thinking : status === "speaking" ? ui.speaking : ui.holdToTalk
  const bars = 9
  return (
    <div className={`voice-mic-wrap ${compact ? "compact" : ""}`}>
      <button
        type="button"
        className={`voice-mic ${listening ? "is-listening" : ""} ${status === "thinking" ? "is-thinking" : ""}`}
        disabled={disabled}
        aria-label={ui.holdToTalk}
        aria-pressed={listening}
        onPointerDown={(e) => {
          if (disabled) return
          e.currentTarget.setPointerCapture(e.pointerId)
          onStart()
        }}
        onPointerUp={() => listening && onStop()}
        onPointerCancel={() => listening && onStop()}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat && !listening) {
            e.preventDefault()
            onStart()
          }
        }}
        onKeyUp={(e) => {
          if ((e.key === " " || e.key === "Enter") && listening) {
            e.preventDefault()
            onStop()
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg className="voice-mic-ring" viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="70" className="ring-track" />
          <circle
            cx="80" cy="80" r="70" className="ring-progress"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <span className="voice-mic-core" style={{ transform: `scale(${1 + (listening ? level * 0.18 : 0)})` }}>
          <MicIcon />
        </span>
      </button>
      <div className="voice-meter" aria-hidden="true">
        {Array.from({ length: bars }, (_, i) => {
          const centre = 1 - Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2)
          const h = listening ? 6 + level * 34 * (0.45 + 0.55 * centre) : 6
          return <i key={i} style={{ height: `${h}px` }} />
        })}
      </div>
      <p className="voice-mic-label" aria-live="polite">
        {label}
        {listening && <span className="voice-countdown"> · {Math.ceil(remaining)} {ui.secondsLeft}</span>}
      </p>
    </div>
  )
}

export function MicIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

export function SpeakerIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4Z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  )
}

// ---------------------------------------------------------------- reply cards

export interface FeedItem {
  id: number
  who: "assistant" | "you"
  text: string
  card?: Card
}

/** The on-screen card that matches every spoken reply. */
export function ReplyCard({ item, lang, onReplay, onLink }: { item: FeedItem; lang: Lang; onReplay: () => void; onLink: (to: string) => void }) {
  const ui = UI[lang]
  if (item.who === "you") {
    return (
      <div className="voice-turn you">
        <small>{ui.you}</small>
        <p>“{item.text}”</p>
      </div>
    )
  }
  const card = item.card ?? { kind: "info" as const }
  return (
    <div className={`voice-turn assistant kind-${card.kind}`}>
      <div className="voice-turn-head">
        <p className="voice-said">{item.text}</p>
        <button type="button" className="icon-button voice-replay" aria-label={ui.listen} onClick={onReplay}>
          <SpeakerIcon />
        </button>
      </div>
      <CardBody card={card} lang={lang} onLink={onLink} />
    </div>
  )
}

function CardBody({ card, lang, onLink }: { card: Card; lang: Lang; onLink: (to: string) => void }) {
  const ui = UI[lang]
  switch (card.kind) {
    case "readback":
      return (
        <div className="voice-readback">
          <span className="voice-eyebrow">{ui.readback}</span>
          <dl>
            {card.rows.map((r) => (
              <div key={r.field}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          {card.note && <p className="voice-note">⚠ {card.note}</p>}
        </div>
      )
    case "saved":
      return (
        <div className={`voice-saved ${card.queued ? "queued" : ""}`}>
          <span className="voice-saved-icon">{card.queued ? "⏳" : <Icon name="check" size={18} />}</span>
          <div>
            <span className="voice-eyebrow">{card.queued ? ui.queued : ui.saved}</span>
            {card.big && (
              <>
                <small>{card.flow === "complaint" ? ui.reference : ui.pehchaanId}</small>
                <strong className="voice-big">{card.big}</strong>
              </>
            )}
            {card.rows?.map((r) => (
              <p key={r.label} className="voice-row"><span>{r.label}</span> {r.value}</p>
            ))}
          </div>
        </div>
      )
    case "record": {
      const d = card.data
      const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`
      const L = { hi: ["इस महीने काम के दिन", "इस महीने कमाई", "बाकी", "मिल चुका", "12 महीने में दिन", "अभी की साइट", "खुली शिकायतें"], mr: ["या महिन्यात कामाचे दिवस", "या महिन्याची कमाई", "बाकी", "मिळाले", "12 महिन्यांत दिवस", "सध्याची साइट", "उघड्या तक्रारी"], bho: ["एह महीना काम के दिन", "एह महीना कमाई", "बाकी", "मिल गइल", "12 महीना में दिन", "अबहीं के साइट", "खुला शिकायत"] }[lang]
      return (
        <div className="voice-record">
          <div className="voice-record-id">
            <strong>{d.name}</strong>
            <span>{d.pehchaanId ?? "—"} · {d.verificationStatus === "VERIFIED" ? "✔" : "…"}</span>
          </div>
          <div className="voice-stats">
            <Stat label={L[0]} value={String(d.daysThisMonth)} />
            <Stat label={L[1]} value={rupees(d.earnedThisMonth)} />
            <Stat label={L[2]} value={rupees(d.pendingTotal)} warn={d.pendingTotal > 0} />
            <Stat label={L[3]} value={rupees(d.paidTotal)} />
            <Stat label={L[4]} value={String(d.daysLast12Months)} />
          </div>
          {d.currentSite && <p className="voice-row"><span>{L[5]}</span> {d.currentSite.name} · {d.currentSite.contractorName}</p>}
          {d.openComplaints.length > 0 && <p className="voice-row"><span>{L[6]}</span> {d.openComplaints.map((c) => c.reference).join(", ")}</p>}
        </div>
      )
    }
    case "schemes": {
      const d = card.data
      const details = SCHEME_DETAILS[lang]
      const pct = Math.min(100, Math.round((d.bocw.daysWorked / d.bocw.requiredDays) * 100))
      return (
        <div className="voice-schemes">
          <div className={`voice-scheme ${card.stage === "bocw" ? "current" : ""}`}>
            <strong>BOCW</strong>
            <div className="voice-progress" role="progressbar" aria-valuenow={d.bocw.daysWorked} aria-valuemin={0} aria-valuemax={d.bocw.requiredDays}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <small>{d.bocw.daysWorked} / {d.bocw.requiredDays}</small>
            <p>{details.bocw}</p>
          </div>
          {(card.stage === "pmsby" || card.stage === "ayushman") && (
            <div className={`voice-scheme ${card.stage === "pmsby" ? "current" : ""}`}>
              <strong>PMSBY</strong>
              <p>{details.pmsby}</p>
            </div>
          )}
          {card.stage === "ayushman" && (
            <div className="voice-scheme current">
              <strong>Ayushman Bharat</strong>
              <p>{details.ayushman}</p>
            </div>
          )}
        </div>
      )
    }
    case "link":
      return (
        <button type="button" className="btn btn-secondary voice-link" onClick={() => onLink(card.to)}>
          {UI[lang].attendance} <Icon name="arrow" size={15} />
        </button>
      )
    default:
      return null
  }
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`voice-stat ${warn ? "warn" : ""}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

// ---------------------------------------------------------------- fallbacks (after 3 failed tries)

export function NumberPad({ maxDigits = 6, onDone, extra }: { maxDigits?: number; onDone: (digits: string) => void; extra?: ReactNode }) {
  const [digits, setDigits] = useState("")
  const press = (d: string) => setDigits((v) => (v.length < maxDigits ? v + d : v))
  return (
    <div className="voice-pad">
      <output className="voice-pad-display" aria-live="polite">{digits || "—"}</output>
      <div className="voice-pad-keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" aria-label="Delete" onClick={() => setDigits((v) => v.slice(0, -1))}>⌫</button>
        <button type="button" onClick={() => press("0")}>0</button>
        <button type="button" className="ok" disabled={!digits} onClick={() => onDone(digits)} aria-label="OK">
          <Icon name="check" size={20} />
        </button>
      </div>
      {extra}
    </div>
  )
}

function TextEntry({ placeholder, onDone, extra }: { placeholder: string; onDone: (text: string) => void; extra?: ReactNode }) {
  const [text, setText] = useState("")
  return (
    <form className="voice-text" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onDone(text.trim()) }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoFocus />
      <button type="submit" className="btn btn-primary" disabled={!text.trim()}><Icon name="check" size={16} /></button>
      {extra}
    </form>
  )
}

export type FallbackAction =
  | { type: "input"; field: Field; value: unknown; display?: string }
  | { type: "answer"; yes: boolean }
  | { type: "correct"; field: Field }
  | { type: "start"; flow: "register" | "attendance" | "complaint" | "workday" | "schemes" | "record" }

/** Buttons / number pad / text box for whatever the assistant is waiting for. */
export function FallbackInput({ state, ctx, lang, onAction, fieldsForCorrection }: {
  state: DialogState
  ctx: VoiceContext
  lang: Lang
  onAction: (a: FallbackAction) => void
  fieldsForCorrection: Field[]
}) {
  const ui = UI[lang]
  const labels = FIELD_LABELS[lang]
  const today = state.today
  const shift = (days: number) => new Date(Date.parse(today) - days * 86400000).toISOString().slice(0, 10)

  if (state.step === "confirm" || state.step === "unknownName" || state.step === "scheme") {
    return (
      <div className="voice-choices two">
        <button type="button" className="voice-choice yes" onClick={() => onAction({ type: "answer", yes: true })}>✔ {ui.yes}</button>
        <button type="button" className="voice-choice no" onClick={() => onAction({ type: "answer", yes: false })}>✕ {ui.no}</button>
      </div>
    )
  }
  if (state.step === "whichField") {
    return (
      <div className="voice-choices">
        <span className="voice-eyebrow">{ui.whatWrong}</span>
        {fieldsForCorrection.map((f) => (
          <button key={f} type="button" className="voice-choice" onClick={() => onAction({ type: "correct", field: f })}>{labels[f]}</button>
        ))}
      </div>
    )
  }
  if (state.step !== "ask" || !state.field) return null
  const field = state.field
  const input = (value: unknown, display?: string) => onAction({ type: "input", field, value, display })
  const noneButton = <button type="button" className="voice-choice subtle" onClick={() => input(null)}>{ui.none}</button>

  switch (field) {
    case "trade":
      return (
        <div className="voice-choices">
          {TRADES.map((t) => <button key={t} type="button" className="voice-choice" onClick={() => input(t)}>{tradeName(lang, t)}</button>)}
        </div>
      )
    case "site":
      return (
        <div className="voice-choices">
          {(ctx.sites ?? []).map((s) => <button key={s.id} type="button" className="voice-choice" onClick={() => input(s.id)}>{s.name}</button>)}
        </div>
      )
    case "employment":
      return (
        <div className="voice-choices">
          {(ctx.employments ?? []).map((e) => <button key={e.id} type="button" className="voice-choice" onClick={() => input(e.id)}>{e.label}</button>)}
        </div>
      )
    case "date":
      return (
        <div className="voice-choices">
          <button type="button" className="voice-choice" onClick={() => input(shift(0))}>{ui.today}</button>
          <button type="button" className="voice-choice" onClick={() => input(shift(1))}>{ui.yesterday}</button>
          <button type="button" className="voice-choice" onClick={() => input(shift(2))}>{ui.dayBefore}</button>
          <input type="date" className="voice-date" max={today} min={shift(31)} aria-label={labels.date} onChange={(e) => e.target.value && input(e.target.value)} />
        </div>
      )
    case "names":
      return <NamesPicker ctx={ctx} state={state} lang={lang} onDone={(ids) => input(ids)} />
    case "count":
      return <NumberPad maxDigits={3} onDone={(d) => input(Number(d))} />
    case "wage":
      return <NumberPad maxDigits={5} onDone={(d) => input(Number(d))} />
    case "amount":
      return <NumberPad maxDigits={7} onDone={(d) => input(Number(d))} extra={noneButton} />
    case "days":
      return <NumberPad maxDigits={4} onDone={(d) => input(Number(d))} extra={noneButton} />
    case "phone":
      return <NumberPad maxDigits={10} onDone={(d) => input(d)} extra={noneButton} />
    case "pastSites":
      return <TextEntry placeholder={labels.pastSites} onDone={(t) => input(t.split(/[,،]/).map((s) => s.trim()).filter(Boolean))} extra={<button type="button" className="voice-choice subtle" onClick={() => input([])}>{ui.none}</button>} />
    case "name":
      return <TextEntry placeholder={labels.name} onDone={(t) => input(t)} />
  }
}

function NamesPicker({ ctx, state, lang, onDone }: { ctx: VoiceContext; state: DialogState; lang: Lang; onDone: (ids: string[]) => void }) {
  const ui = UI[lang]
  const workers = ctx.sites?.find((s) => s.id === state.slots.site?.value)?.workers ?? []
  const [picked, setPicked] = useState<string[]>(state.people.flatMap((p) => (p.id ? [p.id] : [])))
  const toggle = (id: string) => setPicked((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))
  return (
    <div className="voice-names">
      <button type="button" className="voice-choice" onClick={() => setPicked(workers.map((w) => w.id))}>{ui.all}</button>
      {workers.map((w) => (
        <label key={w.id} className={`voice-name ${picked.includes(w.id) ? "on" : ""}`}>
          <input type="checkbox" checked={picked.includes(w.id)} onChange={() => toggle(w.id)} />
          {w.name}
        </label>
      ))}
      <button type="button" className="btn btn-primary" onClick={() => onDone(picked)}><Icon name="check" size={16} /> {ui.ok}</button>
    </div>
  )
}

// ---------------------------------------------------------------- first screen

export function LanguagePicker({ onPick, onHear, onHearAll }: { onPick: (lang: Lang) => void; onHear: (lang: Lang) => void; onHearAll: () => void }) {
  return (
    <section className="voice-langs">
      <h1>अपनी भाषा चुनिए · आपली भाषा निवडा · आपन भाषा चुनीं</h1>
      <button type="button" className="voice-hear-all" onClick={onHearAll}>
        <SpeakerIcon size={22} /> सुनिए / ऐका / सुनीं
      </button>
      <div className="voice-lang-grid">
        {LANGS.map((l) => (
          <div key={l.id} className="voice-lang">
            <button type="button" className="voice-lang-pick" onClick={() => onPick(l.id)}>
              <strong>{l.label}</strong>
              <span>{l.english}</span>
            </button>
            <button type="button" className="voice-lang-hear" aria-label={`${l.english}: ${l.spokenLabel}`} onClick={() => onHear(l.id)}>
              <SpeakerIcon />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
