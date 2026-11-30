import { useEffect, useRef, useState } from "react"
import { Icon } from "../components/AppUI"
import { Recorder } from "./audio.ts"
import { beep, speak, stopSpeaking } from "./speech.ts"
import { voiceApi, type IvrAction } from "./api.ts"
import { MicIcon } from "./VoiceParts"
import "./voice.css"

// Feature-phone fallback, simulated in the browser: the same phone-line (IVR) flow a worker gets by
// calling the Pehchaan number from any phone. Menus by keypad; complaints and names as voice notes.

type Mode = "idle" | "playing" | "gather" | "record" | "sending" | "ended"

export default function PhoneLine() {
  const [callId, setCallId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>("idle")
  const [screen, setScreen] = useState("")
  const [log, setLog] = useState<{ who: "line" | "you"; text: string }[]>([])
  const [from, setFrom] = useState("")
  const [error, setError] = useState("")
  const [recLeft, setRecLeft] = useState(0)
  const [level, setLevel] = useState(0)
  const recorder = useRef<Recorder | null>(null)
  const recTimer = useRef(0)
  const alive = useRef(true)
  const callRef = useRef<string | null>(null)

  useEffect(() => {
    alive.current = true // StrictMode mounts twice in development
    return () => {
      alive.current = false
      stopSpeaking()
      recorder.current?.cancel()
      window.clearInterval(recTimer.current)
    }
  }, [])

  async function send(event: { event: string; digits?: string; audio?: Blob }, id = callRef.current) {
    if (!id) return
    setMode("sending")
    setError("")
    try {
      const res = await voiceApi.ivr({ callId: id, ...event })
      setFrom(res.from)
      await play(res.actions)
    } catch (err) {
      setError((err as Error).message)
      setMode("ended")
    }
  }

  async function play(actions: IvrAction[]) {
    for (const a of actions) {
      if (!alive.current || callRef.current === null) return
      if (a.type === "say") {
        setMode("playing")
        setScreen(a.text)
        setLog((l) => [...l, { who: "line", text: a.text }])
        await speak(a.text, a.lang)
      } else if (a.type === "gather") {
        setMode("gather")
      } else if (a.type === "record") {
        await startVoiceNote(a.maxSeconds)
      } else if (a.type === "hangup") {
        callRef.current = null
        setCallId(null)
        setMode("ended")
      }
    }
  }

  async function startVoiceNote(maxSeconds: number) {
    await beep()
    const rec = new Recorder()
    recorder.current = rec
    rec.onLevel = setLevel
    rec.onLimit = () => void finishVoiceNote()
    try {
      await rec.start()
    } catch {
      setError("Microphone not available")
      setMode("gather")
      return
    }
    setMode("record")
    setRecLeft(maxSeconds)
    recTimer.current = window.setInterval(() => setRecLeft(Math.max(0, Math.ceil(maxSeconds - rec.elapsedMs / 1000))), 200)
  }

  async function finishVoiceNote() {
    const rec = recorder.current
    if (!rec) return
    recorder.current = null
    window.clearInterval(recTimer.current)
    const take = await rec.stop()
    setLog((l) => [...l, { who: "you", text: "🎙️ voice note" }])
    // Silence still goes to the line, which answers with the "not clear" message like a real call.
    await send({ event: "recording", audio: take.wav })
  }

  const call = async () => {
    const id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36)
    callRef.current = id
    setCallId(id)
    setLog([])
    setScreen("…")
    await send({ event: "start" }, id)
  }

  const hangUp = async () => {
    const id = callRef.current
    stopSpeaking()
    recorder.current?.cancel()
    recorder.current = null
    window.clearInterval(recTimer.current)
    callRef.current = null
    setCallId(null)
    setMode("ended")
    if (id) await voiceApi.ivr({ callId: id, event: "hangup" }).catch(() => {})
  }

  const press = (key: string) => {
    if (mode === "playing") stopSpeaking() // barge-in, like a real IVR
    if (!callRef.current || (mode !== "gather" && mode !== "playing")) return
    setLog((l) => [...l, { who: "you", text: `⌨ ${key}` }])
    void send({ event: "digits", digits: key })
  }

  return (
    <div className="voice-page phone-line">
      <header className="voice-head">
        <div>
          <span className="eyebrow">PEHCHAAN · FEATURE PHONE</span>
          <h1>फ़ोन लाइन · Phone line</h1>
          <p>Any phone can call the Pehchaan number: choose language, give consent, then press keys. Complaints and names are left as short voice notes. This is the same call, run in your browser.</p>
        </div>
      </header>

      <div className="phone-wrap">
        <div className="phone">
          <div className="phone-screen" aria-live="polite">
            <small>{callId ? (from ? `☎ ${from}` : "☎ …") : mode === "ended" ? "Call ended" : "Ready"}</small>
            <p>{screen || "Pehchaan helpline"}</p>
            {mode === "record" && (
              <div className="phone-rec">
                <MicIcon size={18} /> REC {recLeft}s
                <span className="phone-rec-level" style={{ width: `${Math.round(level * 100)}%` }} />
              </div>
            )}
            {mode === "sending" && <div className="phone-rec">…</div>}
          </div>
          <div className="phone-keys">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
              <button key={k} type="button" onClick={() => press(k)} disabled={!callId}>{k}</button>
            ))}
          </div>
          <div className="phone-calls">
            {callId ? (
              <>
                {mode === "record" && (
                  <button type="button" className="phone-btn stop" onClick={() => void finishVoiceNote()}>■ Send note</button>
                )}
                <button type="button" className="phone-btn end" onClick={() => void hangUp()} aria-label="End call">
                  <Icon name="phone" size={20} />
                </button>
              </>
            ) : (
              <button type="button" className="phone-btn call" onClick={() => void call()} aria-label="Call Pehchaan">
                <Icon name="phone" size={20} /> Call
              </button>
            )}
          </div>
          {error && <p className="phone-error" role="alert">{error}</p>}
        </div>

        <ol className="phone-log">
          {log.map((l, i) => (
            <li key={i} className={l.who}>{l.text}</li>
          ))}
        </ol>
      </div>
    </div>
  )
}
