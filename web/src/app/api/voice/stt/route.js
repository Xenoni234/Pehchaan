import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';
import { isLanguage, speechToText } from '@/lib/voice/sarvam';
import { overLimit, readAudio, voiceErrorResponse } from '@/lib/voice/http';

// Live transcript while the mic is held: the portal sends the recording so far every ~1.5 s.
// The audio is only held in memory for the length of this request.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  if (overLimit(user.id, 'stt')) return jsonError('Too many voice requests, please wait a minute', 429);
  try {
    const form = await request.formData();
    const lang = String(form.get('lang') || '');
    if (!isLanguage(lang)) return jsonError('Unsupported language', 400);
    const { audio, error: audioError } = await readAudio(form);
    if (audioError) return audioError;
    const result = await speechToText(audio, { lang, mimeType: audio.type || 'audio/wav' });
    return NextResponse.json({ transcript: result.transcript });
  } catch (err) {
    return voiceErrorResponse(err, 'Speech to text error');
  }
}
