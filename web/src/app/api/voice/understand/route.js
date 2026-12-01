import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';
import { isLanguage, speechToText } from '@/lib/voice/sarvam';
import { understand } from '@/lib/voice/nlu';
import { voiceContext } from '@/lib/voice/service';
import { overLimit, readAudio, voiceErrorResponse } from '@/lib/voice/http';

const FLOWS = ['register', 'attendance', 'complaint', 'workday', 'schemes', 'record'];

// One turn of a voice conversation: speech (or typed text) in, transcript plus understood intent,
// yes/no, correction and fields (each with a confidence) out. The audio is transcribed in memory
// and discarded when this request ends; nothing here is stored.
export async function POST(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  try {
    const form = await request.formData();
    const lang = String(form.get('lang') || '');
    if (!isLanguage(lang)) return jsonError('Unsupported language', 400);
    const flowValue = form.get('flow');
    const flow = FLOWS.includes(flowValue) ? flowValue : null;
    const expect = typeof form.get('expect') === 'string' ? String(form.get('expect')).slice(0, 30) : null;
    const siteId = typeof form.get('siteId') === 'string' ? String(form.get('siteId')) : null;

    let transcript = typeof form.get('text') === 'string' ? String(form.get('text')).slice(0, 2000) : '';
    let languageProbability = null;
    if (form.get('audio')) {
      if (overLimit(user.id, 'stt')) return jsonError('Too many voice requests, please wait a minute', 429);
      const { audio, error: audioError } = await readAudio(form);
      if (audioError) return audioError;
      const stt = await speechToText(audio, { lang, mimeType: audio.type || 'audio/wav' });
      transcript = stt.transcript;
      languageProbability = stt.languageProbability;
    }

    const ctx = await voiceContext(user);
    const site = ctx.sites?.find((s) => s.id === siteId);
    const result = understand(transcript, {
      flow,
      expect,
      languageProbability,
      context: {
        sites: ctx.sites?.map((s) => ({ id: s.id, name: s.name })) ?? [],
        workers: site?.workers ?? [],
        employments: ctx.employments ?? [],
      },
    });
    return NextResponse.json({ ...result, languageProbability });
  } catch (err) {
    return voiceErrorResponse(err, 'Voice understanding error');
  }
}
