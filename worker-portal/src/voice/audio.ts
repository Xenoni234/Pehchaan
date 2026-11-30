// Microphone capture for hold-to-talk: 16 kHz mono WAV (what the speech service reads best),
// a live level for the meter, a hard 10-second limit, and a local check for "nothing was said"
// so silence never leaves the phone. Audio exists only in memory and is dropped after use.

export const MAX_SECONDS = 10
const TARGET_RATE = 16000

export type MicError = "denied" | "unsupported"

export interface Take {
  wav: Blob
  durationMs: number
  /** No speech-like sound at all: skip the server and ask again. */
  silent: boolean
}

export class Recorder {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private processor: ScriptProcessorNode | null = null
  private analyser: AnalyserNode | null = null
  private chunks: Float32Array[] = []
  private rmsHistory: number[] = []
  private startedAt = 0
  private raf = 0
  private limitTimer = 0
  private stopped = false

  onLevel: (level: number) => void = () => {}
  onLimit: () => void = () => {}

  static supported() {
    return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof AudioContext !== "undefined"
  }

  async start(): Promise<void> {
    if (!Recorder.supported()) throw "unsupported" satisfies MicError
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    } catch {
      throw "denied" satisfies MicError
    }
    this.ctx = new AudioContext()
    // Started outside a tap (e.g. a phone-line voice note after the prompt plays), the context
    // begins "suspended" and would record silence. The page has had a tap by then, so it may resume.
    if (this.ctx.state === "suspended") await this.ctx.resume().catch(() => {})
    const source = this.ctx.createMediaStreamSource(this.stream)
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 1024
    // ScriptProcessor is deprecated but works everywhere (incl. older Android WebViews) without a
    // separate worklet file; 4096 frames ≈ 85 ms at 48 kHz.
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (e) => {
      if (this.stopped) return
      const data = new Float32Array(e.inputBuffer.getChannelData(0))
      this.chunks.push(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i]
      this.rmsHistory.push(Math.sqrt(sum / data.length))
    }
    source.connect(this.analyser)
    source.connect(this.processor)
    this.processor.connect(this.ctx.destination) // required for onaudioprocess to fire; outputs silence
    this.startedAt = performance.now()
    this.stopped = false

    const buf = new Float32Array(this.analyser.fftSize)
    const tick = () => {
      if (this.stopped || !this.analyser) return
      this.analyser.getFloatTimeDomainData(buf)
      let sum = 0
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
      // Perceptual-ish 0..1 level for the meter.
      this.onLevel(Math.min(1, Math.sqrt(Math.sqrt(sum / buf.length)) * 1.6))
      this.raf = requestAnimationFrame(tick)
    }
    tick()
    this.limitTimer = window.setTimeout(() => this.onLimit(), MAX_SECONDS * 1000)
  }

  get elapsedMs() {
    return this.startedAt ? performance.now() - this.startedAt : 0
  }

  /** Everything recorded so far, for the live transcript. */
  snapshot(): Blob | null {
    if (!this.ctx || !this.chunks.length) return null
    return encodeWav(this.chunks, this.ctx.sampleRate)
  }

  async stop(): Promise<Take> {
    const durationMs = this.elapsedMs
    const rate = this.ctx?.sampleRate ?? 48000
    const chunks = this.chunks
    const rms = this.rmsHistory
    this.teardown()
    const wav = encodeWav(chunks, rate)
    return { wav, durationMs, silent: isSilent(rms) }
  }

  cancel() {
    this.teardown()
  }

  private teardown() {
    this.stopped = true
    cancelAnimationFrame(this.raf)
    window.clearTimeout(this.limitTimer)
    this.processor?.disconnect()
    this.analyser?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close().catch(() => {})
    this.processor = null
    this.analyser = null
    this.stream = null
    this.ctx = null
    this.chunks = [] // the recording is not kept anywhere
    this.rmsHistory = []
    this.onLevel(0)
  }
}

/**
 * True when nothing like speech was captured, so the recording never leaves the phone:
 *  • too quiet: the loudest moments barely register, or
 *  • steady noise (fan, traffic hum, wind hiss): speech rises and falls syllable by syllable,
 *    so its loudness varies a lot from one 85 ms frame to the next; steady noise doesn't.
 * Speech recognisers can "hear" words in steady noise (we've seen "हाँ हाँ हाँ"), which at a
 * read-back would mean a yes nobody said. Errs on the side of sending real speech.
 */
export function isSilent(rms: number[]): boolean {
  if (rms.length < 3) return true
  const sorted = [...rms].sort((a, b) => a - b)
  const peak = sorted[Math.floor(sorted.length * 0.95)]
  if (peak < 0.012) return true
  // Frames with sound in them (ignores the silence before pressing / after letting go).
  const active = rms.filter((r) => r > Math.max(0.006, peak * 0.15))
  if (active.length < 3) return true
  const mean = active.reduce((a, b) => a + b, 0) / active.length
  const sd = Math.sqrt(active.reduce((a, b) => a + (b - mean) ** 2, 0) / active.length)
  return sd / mean < 0.22
}

/** Mono PCM16 WAV at 16 kHz from Float32 chunks at `rate`. */
export function encodeWav(chunks: Float32Array[], rate: number): Blob {
  const length = chunks.reduce((n, c) => n + c.length, 0)
  const input = new Float32Array(length)
  let offset = 0
  for (const c of chunks) {
    input.set(c, offset)
    offset += c.length
  }
  const ratio = rate / TARGET_RATE
  const outLength = Math.floor(length / ratio)
  const samples = new Int16Array(outLength)
  for (let i = 0; i < outLength; i++) {
    // Average the source samples that fall in this output sample (simple low-pass + decimate).
    const start = Math.floor(i * ratio)
    const end = Math.min(length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j]
    const v = Math.max(-1, Math.min(1, sum / Math.max(1, end - start)))
    samples[i] = v < 0 ? v * 0x8000 : v * 0x7fff
  }
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const write = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)))
  write(0, "RIFF")
  view.setUint32(4, 36 + samples.length * 2, true)
  write(8, "WAVE")
  write(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, TARGET_RATE, true)
  view.setUint32(28, TARGET_RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, "data")
  view.setUint32(40, samples.length * 2, true)
  new Int16Array(buffer, 44).set(samples)
  return new Blob([buffer], { type: "audio/wav" })
}
