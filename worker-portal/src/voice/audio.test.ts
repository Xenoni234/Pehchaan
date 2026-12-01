import { test } from "node:test"
import assert from "node:assert/strict"
import { isSilent, encodeWav } from "./audio.ts"

// RMS per ~85 ms frame.
const frames = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i))

test("silence and steady noise never leave the phone; speech does", () => {
  assert.equal(isSilent(frames(30, () => 0.002)), true, "room silence")
  assert.equal(isSilent(frames(30, () => 0.03 + Math.random() * 0.002)), true, "steady hiss / hum")
  // Steady noise that stops when the clip ends (then silence): still steady while it lasts.
  assert.equal(isSilent([...frames(24, () => 0.027 + Math.random() * 0.002), ...frames(8, () => 0)]), true)
  // Speech: syllables at ~4 per second rise and fall.
  assert.equal(isSilent(frames(30, (i) => 0.01 + 0.08 * Math.abs(Math.sin(i * 1.1)))), false, "speech")
  assert.equal(isSilent([0.001, 0.002]), true, "too short")
})

test("WAV is 16 kHz mono PCM", async () => {
  const wav = encodeWav([new Float32Array(48000).fill(0.5)], 48000)
  const view = new DataView(await wav.arrayBuffer())
  assert.equal(view.getUint32(24, true), 16000)
  assert.equal(view.getUint16(22, true), 1)
  assert.equal(wav.size, 44 + 16000 * 2)
})
