import 'server-only';

// Sarvam AI speech APIs (https://docs.sarvam.ai): speech-to-text and text-to-speech for Indian
// languages. Audio is passed through in memory and never written anywhere.

const BASE_URL = process.env.SARVAM_API_URL || 'https://api.sarvam.ai';
const STT_MODEL = process.env.SARVAM_STT_MODEL || 'saaras:v3';
const TTS_MODEL = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
const TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || 'priya';

// App languages → Sarvam language codes. Bhojpuri has no recogniser or voice of its own yet, so it
// uses Hindi for both (the Hindi recogniser transcribes Bhojpuri well; replies are written in
// Bhojpuri and read by the Hindi voice).
export const LANGUAGES = {
  hi: { code: 'hi-IN', label: 'हिन्दी' },
  mr: { code: 'mr-IN', label: 'मराठी' },
  bho: { code: 'hi-IN', label: 'भोजपुरी' },
};
export const isLanguage = (lang) => Object.hasOwn(LANGUAGES, lang);

export class SpeechServiceError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function apiKey() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new SpeechServiceError('Voice is not configured on this server (SARVAM_API_KEY is missing).', 503);
  return key;
}

async function call(path, init, timeoutMs) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'api-subscription-key': apiKey(), ...init.headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err instanceof SpeechServiceError) throw err;
    throw new SpeechServiceError(err?.name === 'TimeoutError' ? 'Speech service timed out' : 'Speech service unreachable');
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body?.error?.message || body?.detail || `Speech service error ${response.status}`;
    console.error('Sarvam error:', response.status, message);
    throw new SpeechServiceError(response.status === 429 ? 'Speech service is busy, please retry' : 'Speech service failed', response.status === 429 ? 429 : 502);
  }
  return body;
}

/**
 * Transcribes a short recording (WAV/WebM/MP3/OGG). Returns the transcript, the detected language
 * and Sarvam's confidence in that language (0..1, when it reports one).
 */
export async function speechToText(audio, { lang, filename = 'speech.wav', mimeType = 'audio/wav' }) {
  const form = new FormData();
  form.append('file', audio instanceof Blob ? audio : new Blob([audio], { type: mimeType }), filename);
  form.append('model', STT_MODEL);
  form.append('language_code', LANGUAGES[lang]?.code || 'unknown');
  const body = await call('/speech-to-text', { method: 'POST', body: form }, 15000);
  return {
    transcript: String(body?.transcript || '').trim(),
    languageCode: body?.language_code || null,
    languageProbability: typeof body?.language_probability === 'number' ? body.language_probability : null,
  };
}

// Spoken replies repeat a lot ("Haan boliye", read-backs of common prompts), so keep recent ones.
const TTS_CACHE_LIMIT = 300;
const ttsCache = new Map();

/** Speaks `text` in `lang`. Returns MP3 bytes. */
export async function textToSpeech(text, { lang, format = 'mp3', sampleRate = 22050 }) {
  const cacheKey = `${lang}|${format}|${sampleRate}|${text}`;
  if (ttsCache.has(cacheKey)) {
    const hit = ttsCache.get(cacheKey);
    ttsCache.delete(cacheKey);
    ttsCache.set(cacheKey, hit); // most recently used last
    return hit;
  }
  const body = await call(
    '/text-to-speech',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        target_language_code: LANGUAGES[lang]?.code || 'hi-IN',
        model: TTS_MODEL,
        speaker: TTS_SPEAKER,
        pace: 0.95, // a little slower than default: clearer on phone speakers
        speech_sample_rate: sampleRate,
        output_audio_codec: format,
      }),
    },
    15000
  );
  const b64 = body?.audios?.[0];
  if (!b64) throw new SpeechServiceError('Speech service returned no audio');
  const audio = Buffer.from(b64, 'base64');
  ttsCache.set(cacheKey, audio);
  if (ttsCache.size > TTS_CACHE_LIMIT) ttsCache.delete(ttsCache.keys().next().value);
  return audio;
}
