import 'server-only';
import prisma from '@/lib/prisma';
import { speechToText } from './sarvam.js';
import { understand, CONFIDENCE_THRESHOLD } from './nlu.js';
import { IVR_TRADES, ivrSay, spellOut } from './ivrPrompts.js';
import { enrolWorker, fileComplaint, recordConsent, schemeInfo, voiceContext, workerRecord, VoiceActionError } from './service.js';

// Phone line for feature phones. Provider-neutral: a telephony adapter (Exotel, Twilio, ...) turns
// each call event into `handleIvrEvent` and plays back the returned actions:
//
//   { type: 'say', text, lang }                          speak (fetch audio from /api/voice/tts)
//   { type: 'gather', numDigits, timeoutSeconds }        wait for keypad digits
//   { type: 'record', maxSeconds, beep }                 record a voice note, then send it back
//   { type: 'hangup' }
//
// Menus use the keypad (reliable on any phone); names and complaints are voice notes, transcribed
// in memory and discarded. Three failed tries on a step end the call politely.

const MAX_ATTEMPTS = 3;
const LANG_BY_KEY = { 1: 'hi', 2: 'mr', 3: 'bho' };

const say = (lang, key, params) => ({ type: 'say', text: ivrSay(lang, key, params), lang });
const gather = (numDigits = 1) => ({ type: 'gather', numDigits, timeoutSeconds: 8 });
const record = () => ({ type: 'record', maxSeconds: 10, beep: true });
const hangup = () => ({ type: 'hangup' });

const lastTen = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

async function findWorkerByPhone(phone) {
  const ten = lastTen(phone);
  if (ten.length !== 10) return null;
  return prisma.worker.findFirst({ where: { phone: ten }, include: { user: true } });
}

function complaintSummary(lang, { amount, days }) {
  const parts = {
    hi: [amount && `${amount} रुपये`, days && `${days} दिन से`],
    mr: [amount && `${amount} रुपये`, days && `${days} दिवसांपासून`],
    bho: [amount && `${amount} रुपया`, days && `${days} दिन से`],
  }[lang].filter(Boolean);
  if (parts.length) return parts.join(', ');
  return { hi: 'आपकी शिकायत', mr: 'तुमची तक्रार', bho: 'राउर शिकायत' }[lang];
}

/** One step of a call. Returns the actions to play next. */
export async function handleIvrEvent({ callId, from, event, digits = '', audio = null, mimeType = 'audio/wav' }) {
  if (!callId || !from) throw new VoiceActionError('callId and from are required', 400, 'bad_call');
  let call = await prisma.voiceCall.findUnique({ where: { callId } });
  if (!call) call = await prisma.voiceCall.create({ data: { callId, phone: lastTen(from) || String(from), state: { step: 'lang', attempts: 0 } } });
  const state = { attempts: 0, ...(call.state || {}) };
  const lang = state.lang || 'hi';
  let actions;

  const save = async (next) => {
    await prisma.voiceCall.update({ where: { callId }, data: { state: next, language: next.lang ?? call.language } });
  };
  // Move to `step`, resetting the failure count.
  const goto = async (step, extra = {}) => save({ ...state, ...extra, step, attempts: 0 });
  // Stay on the step after a failure; after three, end the call.
  const retry = async (prompt, repeatActions) => {
    const attempts = (state.attempts || 0) + 1;
    if (attempts >= MAX_ATTEMPTS) {
      await save({ ...state, step: 'ended', attempts });
      return [say(lang, 'tooMany'), hangup()];
    }
    await save({ ...state, attempts });
    return [say(lang, prompt), ...repeatActions];
  };

  const menuActions = async (worker) => {
    if (!worker) {
      await goto('register-offer');
      return [say(lang, 'unknownCaller'), gather()];
    }
    await goto('menu', { workerId: worker.id });
    return [say(lang, 'menu'), gather()];
  };

  try {
    if (event === 'hangup') {
      await save({ ...state, step: 'ended' });
      return [];
    }
    if (event === 'start' || state.step === 'lang' && event !== 'digits') {
      await goto('lang');
      return [say('hi', 'welcome'), say('mr', 'welcome'), say('bho', 'welcome'), gather()];
    }

    switch (state.step) {
      case 'lang': {
        const chosen = LANG_BY_KEY[digits];
        if (!chosen) return retry('badKey', [say('hi', 'welcome'), say('mr', 'welcome'), say('bho', 'welcome'), gather()]);
        await goto('consent', { lang: chosen });
        return [say(chosen, 'consent'), gather()];
      }
      case 'consent': {
        if (digits !== '1') {
          await save({ ...state, step: 'ended' });
          return [say(lang, 'noConsent'), hangup()];
        }
        await recordConsent({ phone: lastTen(from), language: lang, channel: 'PHONE' });
        return menuActions(await findWorkerByPhone(from));
      }
      case 'register-offer': {
        if (digits !== '1') return retry('badKey', [say(lang, 'unknownCaller'), gather()]);
        await goto('reg-name');
        return [say(lang, 'askName'), record()];
      }
      case 'reg-name': {
        if (event !== 'recording' || !audio) return retry('noise', [say(lang, 'askName'), record()]);
        const stt = await speechToText(audio, { lang, mimeType });
        const result = understand(stt.transcript, { flow: 'register', expect: 'name', languageProbability: stt.languageProbability });
        const name = result.fields.name;
        if (result.noise || !name || name.confidence < CONFIDENCE_THRESHOLD) return retry('noise', [say(lang, 'askName'), record()]);
        await goto('reg-name-confirm', { name: name.value, spokenName: name.spoken, nameTranscript: stt.transcript });
        return [say(lang, 'confirmName', { name: name.spoken }), gather()];
      }
      case 'reg-name-confirm': {
        if (digits === '2') {
          await goto('reg-name');
          return [say(lang, 'askName'), record()];
        }
        if (digits !== '1') return retry('badKey', [say(lang, 'confirmName', { name: state.spokenName }), gather()]);
        await goto('reg-trade');
        return [say(lang, 'askTrade'), gather()];
      }
      case 'reg-trade': {
        const trade = IVR_TRADES[digits];
        if (!trade) return retry('badKey', [say(lang, 'askTrade'), gather()]);
        const { worker } = await enrolWorker({
          enrolledBy: null,
          name: state.name,
          trade,
          phone: lastTen(from),
          language: lang,
          transcript: state.nameTranscript,
          clientRef: `ivr-${callId}`.slice(0, 64),
          channel: 'PHONE',
        });
        await goto('after', { workerId: worker.id, name: undefined, spokenName: undefined, nameTranscript: undefined });
        return [say(lang, 'enrolled', { id: spellOut(worker.pehchaanId) }), gather()];
      }
      case 'menu': {
        const worker = state.workerId ? await prisma.worker.findUnique({ where: { id: state.workerId } }) : null;
        if (!worker) return menuActions(null);
        if (digits === '1') {
          await goto('complaint');
          return [say(lang, 'askComplaint'), record()];
        }
        if (digits === '2') {
          const r = await workerRecord(worker);
          await goto('after');
          return [say(lang, 'record1', { days: r.daysThisMonth, earned: r.earnedThisMonth }), say(lang, 'record2', { pending: r.pendingTotal }), gather()];
        }
        if (digits === '3') {
          const s = await schemeInfo(worker);
          await goto('after');
          return [say(lang, 'bocw', { days: s.bocw.daysWorked, remaining: s.bocw.remainingDays }), say(lang, 'pmsby'), say(lang, 'ayushman'), gather()];
        }
        return retry('badKey', [say(lang, 'menu'), gather()]);
      }
      case 'complaint': {
        if (event !== 'recording' || !audio) return retry('noise', [say(lang, 'askComplaint'), record()]);
        const worker = await prisma.worker.findUnique({ where: { id: state.workerId } });
        const stt = await speechToText(audio, { lang, mimeType });
        const ctx = await voiceContext({ role: 'WORKER', worker });
        const result = understand(stt.transcript, { flow: 'complaint', expect: 'amount', languageProbability: stt.languageProbability, context: { employments: ctx.employments } });
        if (result.noise) return retry('noise', [say(lang, 'askComplaint'), record()]);
        const sure = (f) => (f && f.confidence >= CONFIDENCE_THRESHOLD ? f.value : null);
        const pending = {
          amount: sure(result.fields.amount),
          days: sure(result.fields.days),
          employmentId: sure(result.fields.employment),
          transcript: stt.transcript,
        };
        await goto('complaint-confirm', { complaint: pending });
        return [say(lang, 'confirmComplaint', { summary: complaintSummary(lang, pending) }), gather()];
      }
      case 'complaint-confirm': {
        if (digits === '2') {
          await goto('complaint', { complaint: undefined });
          return [say(lang, 'askComplaint'), record()];
        }
        if (digits !== '1') return retry('badKey', [say(lang, 'confirmComplaint', { summary: complaintSummary(lang, state.complaint || {}) }), gather()]);
        const worker = await prisma.worker.findUnique({ where: { id: state.workerId } });
        const c = state.complaint;
        const { complaint } = await fileComplaint({
          worker,
          userId: worker.userId,
          phone: lastTen(from),
          employmentId: c.employmentId,
          amount: c.amount,
          pendingDays: c.days,
          transcript: c.transcript,
          language: lang,
          channel: 'PHONE',
          clientRef: `ivr-${callId}`.slice(0, 64),
        });
        await goto('after', { complaint: undefined });
        return [say(lang, 'complaintSaved', { ref: spellOut(complaint.reference) }), gather()];
      }
      case 'after': {
        if (digits === '9') {
          const worker = state.workerId ? await prisma.worker.findUnique({ where: { id: state.workerId } }) : null;
          return menuActions(worker);
        }
        await save({ ...state, step: 'ended' });
        return [say(lang, 'bye'), hangup()];
      }
      default:
        actions = [say(lang, 'bye'), hangup()];
        await save({ ...state, step: 'ended' });
        return actions;
    }
  } catch (err) {
    console.error('IVR error:', err);
    if (err instanceof VoiceActionError && err.code === 'phone_taken') {
      return menuActions(await findWorkerByPhone(from));
    }
    return [say(lang, 'error'), hangup()];
  }
}
