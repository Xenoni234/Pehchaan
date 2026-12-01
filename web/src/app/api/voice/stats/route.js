import { NextResponse } from 'next/server';
import { z } from 'zod';
import { parseBody, requireUser } from '@/lib/dal';
import { logInteraction } from '@/lib/voice/service';

// After a voice save: how long it took and how many retries it needed. Feeds the admin pilot
// metrics (time per day for contractors, share saved on the first or second try). No audio, no text.
const statsSchema = z.object({
  flow: z.enum(['register', 'attendance', 'complaint', 'workday']),
  lang: z.enum(['hi', 'mr', 'bho']),
  durationMs: z.number().int().min(0).max(60 * 60 * 1000),
  retries: z.number().int().min(0).max(100),
});

export async function POST(request) {
  const { user, error } = await requireUser(['WORKER', 'CONTRACTOR']);
  if (error) return error;
  const { data, error: bodyError } = await parseBody(request, statsSchema);
  if (bodyError) return bodyError;
  await logInteraction({ userId: user.id, language: data.lang, intent: 'save-stats', record: { flow: data.flow, durationMs: data.durationMs, retries: data.retries } });
  return NextResponse.json({ ok: true });
}
