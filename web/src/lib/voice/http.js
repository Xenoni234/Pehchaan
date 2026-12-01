import 'server-only';
import { NextResponse } from 'next/server';
import { jsonError } from '@/lib/dal';
import { SpeechServiceError } from './sarvam.js';
import { VoiceActionError } from './service.js';

/** Maps voice errors to JSON responses; anything else is logged and becomes a 500. */
export function voiceErrorResponse(err, fallback = 'Something went wrong') {
  if (err instanceof VoiceActionError) {
    // The code is in the body (not only a header) so the portal can read it cross-origin.
    const res = NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    res.headers.set('X-Error-Code', err.code);
    return res;
  }
  if (err instanceof SpeechServiceError) return jsonError(err.message, err.status);
  console.error(fallback, err);
  return jsonError(fallback, 500);
}

// Speech calls cost money: cap each user to a generous rate (a 10-second utterance makes about
// eight partial-transcript calls plus one final one).
const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = { stt: 400, tts: 400 };
const buckets = new Map();

export function overLimit(userId, kind) {
  const key = `${kind}:${userId}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.start > WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 });
    if (buckets.size > 10000) buckets.delete(buckets.keys().next().value);
    return false;
  }
  bucket.count += 1;
  return bucket.count > LIMITS[kind];
}

export const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // 10 s of 16 kHz WAV is ~320 KB

/** Reads the uploaded recording from multipart form data, or returns an error response. */
export async function readAudio(form) {
  const audio = form.get('audio');
  if (!audio || typeof audio === 'string') return { error: jsonError('No audio received', 400) };
  if (audio.size === 0) return { error: jsonError('Empty recording', 400) };
  if (audio.size > MAX_AUDIO_BYTES) return { error: jsonError('Recording is too long', 413) };
  if (audio.type && !/^audio\//.test(audio.type)) return { error: jsonError('Unsupported audio type', 415) };
  return { audio };
}

/** An IVR call event from multipart form data or JSON (see app/api/voice/ivr/route.js). */
export async function readIvrBody(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('multipart/form-data')) {
    const form = await request.formData();
    const file = form.get('audio');
    let audio = null;
    if (file && typeof file !== 'string') {
      if (file.size > MAX_AUDIO_BYTES) throw Object.assign(new Error('Recording is too long'), { status: 413 });
      audio = file;
    }
    return {
      callId: String(form.get('callId') || ''),
      from: String(form.get('from') || ''),
      event: String(form.get('event') || ''),
      digits: String(form.get('digits') || ''),
      audio,
      mimeType: audio?.type || 'audio/wav',
    };
  }
  const body = await request.json();
  const audio = body.audioBase64 ? Buffer.from(String(body.audioBase64), 'base64') : null;
  if (audio && audio.length > MAX_AUDIO_BYTES) throw Object.assign(new Error('Recording is too long'), { status: 413 });
  return {
    callId: String(body.callId || ''),
    from: String(body.from || ''),
    event: String(body.event || ''),
    digits: String(body.digits || ''),
    audio,
    mimeType: String(body.mimeType || 'audio/wav'),
  };
}
