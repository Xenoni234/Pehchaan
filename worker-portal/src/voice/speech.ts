import { bearer, WEB_URL } from "./api.ts"
import type { Lang } from "./prompts.ts"

// Spoken replies. Audio comes from the server's Sarvam voice and is kept in Cache Storage, so
// replies heard before also play offline; if neither works, the phone's own voice reads it.

const CACHE = "pehchaan-voice-tts-v1"
const BCP47: Record<Lang, string> = { hi: "hi-IN", mr: "mr-IN", bho: "hi-IN" }

let current: HTMLAudioElement | null = null
let currentUrl: string | null = null
let generation = 0

async function fetchSpeech(text: string, lang: Lang): Promise<Blob> {
  const url = `${WEB_URL}/api/voice/tts?lang=${lang}&text=${encodeURIComponent(text)}`
  const key = new Request(url)
  let cache: Cache | null = null
  try {
    cache = await caches.open(CACHE)
    const hit = await cache.match(key)
    if (hit) return await hit.blob()
  } catch {
    /* Cache Storage unavailable (private mode / http): fetch every time */
  }
  const response = await fetch(url, { headers: { Authorization: await bearer() } })
  if (!response.ok) throw new Error(`tts ${response.status}`)
  if (cache) await cache.put(key, response.clone()).catch(() => {})
  return response.blob()
}

function speakWithDevice(text: string, lang: Lang): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = BCP47[lang]
    const voice = speechSynthesis.getVoices().find((v) => v.lang === BCP47[lang])
    if (voice) u.voice = voice
    u.rate = 0.95
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.speak(u)
  })
}

/** Speaks `text`; resolves when finished, or immediately when interrupted by `stopSpeaking`. */
export async function speak(text: string, lang: Lang): Promise<void> {
  const mine = ++generation
  stopAudio()
  let blob: Blob
  try {
    blob = await fetchSpeech(text, lang)
  } catch {
    if (mine !== generation) return
    return speakWithDevice(text, lang)
  }
  if (mine !== generation) return
  currentUrl = URL.createObjectURL(blob)
  const audio = new Audio(currentUrl)
  current = audio
  await new Promise<void>((resolve) => {
    audio.onended = () => resolve()
    audio.onerror = () => resolve()
    audio.onpause = () => resolve()
    audio.play().catch(() => {
      // Autoplay blocked before the first tap: the card still shows the text.
      resolve()
    })
  })
  if (current === audio) stopAudio()
}

function stopAudio() {
  if (current) {
    current.onpause = null
    current.pause()
  }
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  current = null
  currentUrl = null
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel()
}

/** Stops whatever is being said (e.g. the person pressed the mic to answer). */
export function stopSpeaking() {
  generation++
  stopAudio()
}

/** Warms the cache with prompts that are likely next (so they play instantly and offline). */
export function prefetch(texts: string[], lang: Lang) {
  for (const t of texts) void fetchSpeech(t, lang).catch(() => {})
}

let sfx: AudioContext | null = null
function tone(freq: number, start: number, duration: number, volume = 0.18) {
  sfx ??= new AudioContext()
  const ctx = sfx
  if (ctx.state === "suspended") void ctx.resume().catch(() => {})
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "sine"
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, ctx.currentTime + start)
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(ctx.currentTime + start)
  osc.stop(ctx.currentTime + start + duration + 0.05)
}

/** Rising two-note chime played when a record is saved. */
export function chime(): Promise<void> {
  try {
    tone(784, 0, 0.18) // G5
    tone(1175, 0.14, 0.32) // D6
  } catch {
    /* no audio output */
  }
  return new Promise((r) => setTimeout(r, 450))
}

/** Short ticks so people know the mic opened and closed. */
export function micCue(kind: "open" | "close") {
  try {
    if (kind === "open") tone(880, 0, 0.07, 0.12)
    else tone(660, 0, 0.07, 0.12)
  } catch {
    /* no audio output */
  }
}

/** Beep before a phone-line voice note. */
export function beep() {
  try {
    tone(1000, 0, 0.35, 0.2)
  } catch {
    /* no audio output */
  }
  return new Promise((r) => setTimeout(r, 400))
}
