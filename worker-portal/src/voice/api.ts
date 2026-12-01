import { supabase } from "../data/services/supabaseClient"
import { ApiError } from "../data/services/webApi"
import type { Lang, Flow } from "./prompts.ts"
import type { NluResult, RecordData, SchemeData, VoiceContext } from "./dialog.ts"

// Voice endpoints on the Pehchaan web app (/api/voice/*), called with the portal's Supabase session.
export const WEB_URL = import.meta.env.VITE_WEB_URL ?? "http://localhost:3000"

export class VoiceApiError extends ApiError {
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message, status)
    this.code = code
  }
  /** The request never reached the server (offline, DNS, dropped connection). */
  get offline() {
    return this.status === 0
  }
}

export async function bearer(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  if (!data.session?.access_token) throw new VoiceApiError("Please log in again.", 401)
  return `Bearer ${data.session.access_token}`
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set("Authorization", await bearer())
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json")
  let response: Response
  try {
    response = await fetch(`${WEB_URL}${path}`, { ...init, headers })
  } catch {
    throw new VoiceApiError("Could not reach Pehchaan. Check your connection.", 0)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new VoiceApiError(data?.error || "Something went wrong.", response.status, data?.code ?? response.headers.get("X-Error-Code") ?? undefined)
  return data as T
}

export const voiceApi = {
  context: () => request<VoiceContext>("/api/voice/context"),

  /** Live transcript of the recording so far. */
  partial: (audio: Blob, lang: Lang, signal?: AbortSignal) => {
    const form = new FormData()
    form.append("audio", audio, "partial.wav")
    form.append("lang", lang)
    return request<{ transcript: string }>("/api/voice/stt", { method: "POST", body: form, signal })
  },

  /** Final understanding of what was said (audio) or typed/re-read (text). */
  understand: (opts: { audio?: Blob; text?: string; lang: Lang; flow: Flow | null; expect: string | null; siteId?: string }) => {
    const form = new FormData()
    if (opts.audio) form.append("audio", opts.audio, "speech.wav")
    if (opts.text) form.append("text", opts.text)
    form.append("lang", opts.lang)
    if (opts.flow) form.append("flow", opts.flow)
    form.append("expect", opts.expect ?? "")
    if (opts.siteId) form.append("siteId", opts.siteId)
    return request<NluResult & { languageProbability: number | null }>("/api/voice/understand", { method: "POST", body: form })
  },

  consent: (lang: Lang) => request<{ consentVersion: string }>("/api/voice/consent", { method: "POST", body: JSON.stringify({ lang }) }),
  enrol: (payload: Record<string, unknown>) => request<Record<string, unknown>>("/api/voice/enrol", { method: "POST", body: JSON.stringify(payload) }),
  attendance: (payload: Record<string, unknown>) => request<Record<string, unknown>>("/api/voice/attendance", { method: "POST", body: JSON.stringify(payload) }),
  complaint: (payload: Record<string, unknown>) => request<Record<string, unknown>>("/api/voice/complaint", { method: "POST", body: JSON.stringify(payload) }),
  workday: (payload: Record<string, unknown>) => request<Record<string, unknown>>("/api/voice/workday", { method: "POST", body: JSON.stringify(payload) }),
  record: () => request<RecordData>("/api/voice/record"),
  /** How long a save took and how many retries it needed (pilot metrics). Best-effort. */
  saveStats: (stats: { flow: string; lang: Lang; durationMs: number; retries: number }) =>
    request<{ ok: true }>("/api/voice/stats", { method: "POST", body: JSON.stringify(stats) }),
  schemes: () => request<SchemeData>("/api/voice/schemes"),

  /** One step of the simulated phone call (feature-phone fallback). */
  ivr: (event: { callId: string; event: string; digits?: string; audio?: Blob }) => {
    const form = new FormData()
    form.append("callId", event.callId)
    form.append("event", event.event)
    if (event.digits) form.append("digits", event.digits)
    if (event.audio) form.append("audio", event.audio, "voice-note.wav")
    return request<{ actions: IvrAction[]; from: string }>("/api/voice/ivr/simulate", { method: "POST", body: form })
  },
}

export type IvrAction =
  | { type: "say"; text: string; lang: Lang }
  | { type: "gather"; numDigits: number; timeoutSeconds: number }
  | { type: "record"; maxSeconds: number; beep: boolean }
  | { type: "hangup" }

/** Sends a queued save; used by the outbox. */
export function sendSave(flow: "register" | "attendance" | "complaint" | "workday", payload: Record<string, unknown>) {
  if (flow === "register") return voiceApi.enrol(payload)
  if (flow === "attendance") return voiceApi.attendance(payload)
  if (flow === "workday") return voiceApi.workday(payload)
  return voiceApi.complaint(payload)
}
