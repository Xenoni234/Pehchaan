import { jsonError, requireUser } from '@/lib/dal';
import { isLanguage, textToSpeech } from '@/lib/voice/sarvam';
import { overLimit, voiceErrorResponse } from '@/lib/voice/http';

// A spoken reply as MP3. GET so the portal can keep replies in its Cache Storage and still
// speak them offline.
export async function GET(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') || '';
  const text = (searchParams.get('text') || '').trim();
  if (!isLanguage(lang)) return jsonError('Unsupported language', 400);
  if (!text || text.length > 300) return jsonError('Text must be 1–300 characters', 400);
  if (overLimit(user.id, 'tts')) return jsonError('Too many voice requests, please wait a minute', 429);
  try {
    const audio = await textToSpeech(text, { lang });
    return new Response(audio, {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=2592000, immutable' },
    });
  } catch (err) {
    return voiceErrorResponse(err, 'Text to speech error');
  }
}
