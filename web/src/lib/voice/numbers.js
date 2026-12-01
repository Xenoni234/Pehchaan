// Spoken numbers, money and durations in Hindi, Marathi, Bhojpuri and Hinglish.
//   "आठ सौ" → 800 · "डेढ़ हज़ार" → 1500 · "आठशे" (mr) → 800 · "do hafte" → 14 days
import { norm, tokens, toLatin } from './translit.js';

// Every entry is written as people (or the speech recogniser) write it; keys are normalised
// through the same pipeline as transcripts, so Devanagari and Latin spellings both work.
const HINDI_1_TO_100 =
  'एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस ' +
  'इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस ' +
  'छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस ' +
  'अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ ' +
  'तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर ' +
  'छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी ' +
  'नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे';

const MARATHI = {
  दोन: 2, पाच: 5, सहा: 6, नऊ: 9, दहा: 10, अकरा: 11, बारा: 12, तेरा: 13, चौदा: 14, पंधरा: 15,
  सोळा: 16, सतरा: 17, अठरा: 18, एकोणीस: 19, वीस: 20, एकवीस: 21, बावीस: 22, तेवीस: 23, चोवीस: 24,
  पंचवीस: 25, सव्वीस: 26, सत्तावीस: 27, अठ्ठावीस: 28, एकोणतीस: 29, चाळीस: 40, पन्नास: 50, ऐंशी: 80,
  नव्वद: 90, शंभर: 100,
};

// Latin spellings used in Hinglish and by people typing, plus Bhojpuri forms.
const LATIN = {
  zero: 0, shunya: 0, sifar: 0,
  ek: 1, one: 1, do: 2, du: 2, two: 2, don: 2, teen: 3, tin: 3, three: 3, char: 4, chaar: 4, four: 4,
  panch: 5, paanch: 5, pach: 5, five: 5, chhah: 6, chhe: 6, che: 6, chah: 6, saha: 6, six: 6,
  saat: 7, sat: 7, seven: 7, aath: 8, aat: 8, eight: 8, nau: 9, nine: 9, das: 10, daha: 10, ten: 10,
  gyarah: 11, barah: 12, bara: 12, terah: 13, chaudah: 14, pandrah: 15, pandhra: 15, solah: 16,
  satrah: 17, atharah: 18, unnis: 19, bees: 20, bis: 20, vees: 20, tees: 30, tis: 30, chalis: 40,
  pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
  sau: 100, hundred: 100, hazaar: 1000, hazar: 1000, hajar: 1000, thousand: 1000, lakh: 100000,
};

const MULTIPLIERS = { सौ: 100, शंभर: 100, हज़ार: 1000, हजार: 1000, लाख: 100000, sau: 100, hundred: 100, hazaar: 1000, hajar: 1000, thousand: 1000, lakh: 100000, lac: 100000 };

// Fractions that change the number that follows: "डेढ़ सौ" 150, "ढाई हज़ार" 2500, "साढ़े आठ सौ" 850.
const FRACTIONS = { डेढ़: 1.5, डेढ: 1.5, ढाई: 2.5, अढ़ाई: 2.5, अडीच: 2.5, dedh: 1.5, derh: 1.5, dhai: 2.5, adhai: 2.5, adich: 2.5 };
const ADDERS = { साढ़े: 0.5, साडे: 0.5, सवा: 0.25, पौने: -0.25, saadhe: 0.5, sadhe: 0.5, sade: 0.5, sava: 0.25, savva: 0.25, paune: -0.25 };

const key = (word) => norm(toLatin(word));

const WORD_VALUES = new Map();
HINDI_1_TO_100.split(/\s+/).forEach((w, i) => WORD_VALUES.set(key(w), i + 1));
WORD_VALUES.set(key('सौ'), 100);
WORD_VALUES.set(key('छः'), 6);
WORD_VALUES.set(key('छे'), 6);
WORD_VALUES.set(key('पांच'), 5);
WORD_VALUES.set(key('शून्य'), 0);
WORD_VALUES.set(key('जीरो'), 0);
for (const [w, v] of Object.entries(MARATHI)) WORD_VALUES.set(key(w), v);
for (const [w, v] of Object.entries(LATIN)) if (!WORD_VALUES.has(norm(w))) WORD_VALUES.set(norm(w), v);
// Marathi tens.
for (const [w, v] of Object.entries({ तीस: 30, साठ: 60, सत्तर: 70 })) WORD_VALUES.set(key(w), v);

const MULT = new Map(Object.entries(MULTIPLIERS).map(([w, v]) => [key(w), v]));
const FRAC = new Map(Object.entries(FRACTIONS).map(([w, v]) => [key(w), v]));
const ADD = new Map(Object.entries(ADDERS).map(([w, v]) => [key(w), v]));

// Marathi hundreds are one word: आठशे (800), पाचशे (500), साडेसातशे (750).
const SHE = /^(.+?)a?she$/;

// "kar do", "bata do", "de do": here "do" is a verb ending, not the number 2.
// "mere saath" (with me) is spelled like "saath" (sixty).
const NOT_A_NUMBER_AFTER = {
  do: ['kar', 'kara', 'de', 'bata', 'likh', 'dikha', 'sun', 'suna', 'bol', 'rakh', 'save', 'chalu', 'band', 'jod'].map((w) => norm(w)),
  sath: ['ke', 'ki', 'mere', 'hamare', 'unke', 'iske', 'uske', 'sab', 'apne'].map((w) => norm(w)),
};

function isNumberAt(toks, i) {
  const guard = NOT_A_NUMBER_AFTER[norm(toks[i])];
  return !(guard && i > 0 && guard.includes(norm(toks[i - 1])));
}

/** Value of a single token (digits or a number word), or null. */
function tokenValue(tok) {
  if (/^\d+(\.\d+)?$/.test(tok)) return Number(tok);
  const n = norm(tok);
  if (WORD_VALUES.has(n)) return WORD_VALUES.get(n);
  const she = n.match(SHE);
  if (she) {
    if (WORD_VALUES.has(she[1])) return WORD_VALUES.get(she[1]) * 100;
    // साडेसातशे → "sadesat" + "she"
    for (const [add, delta] of ADD) {
      if (she[1].startsWith(add) && WORD_VALUES.has(she[1].slice(add.length))) {
        return (WORD_VALUES.get(she[1].slice(add.length)) + delta) * 100;
      }
    }
  }
  return null;
}

/**
 * Every number spoken in `text`, in order, with the token span it came from.
 * Groups like "आठ सौ पचास" (850) and "डेढ़ हज़ार" (1500) become one number.
 */
export function findNumbers(text) {
  const toks = Array.isArray(text) ? text : tokens(text);
  const found = [];
  let i = 0;
  while (i < toks.length) {
    const start = i;
    let total = 0;
    let current = null;
    let used = false;
    let pending = 0; // fraction/adder waiting for its number
    let pendingKind = null;

    while (i < toks.length) {
      const n = norm(toks[i]);
      if (FRAC.has(n) || ADD.has(n)) {
        if (used && current !== null) break; // starts a new number
        pendingKind = FRAC.has(n) ? 'frac' : 'add';
        pending = FRAC.has(n) ? FRAC.get(n) : ADD.get(n);
        i++;
        used = true;
        continue;
      }
      if (MULT.has(n) && n !== 'so') {
        const m = MULT.get(n);
        let base = current ?? (pendingKind === 'frac' ? pending : pendingKind === 'add' ? null : 1);
        if (pendingKind === 'add' && current !== null) base = current + pending;
        if (base === null) break;
        total += base * m;
        current = null;
        pending = 0;
        pendingKind = null;
        used = true;
        i++;
        continue;
      }
      const v = isNumberAt(toks, i) ? tokenValue(toks[i]) : null;
      if (v === null) break;
      if (current !== null) {
        // "do teen" (2-3) or two separate numbers: stop here unless it reads like "800 50".
        if (!(current >= 100 && v < 100) && !(current % 1000 === 0 && v < 1000)) break;
        current += v;
      } else {
        current = v;
        if (pendingKind === 'frac') {
          // "डेढ़ दो" isn't meaningful; treat the fraction as its own number.
          total += pending;
          pending = 0;
          pendingKind = null;
        }
      }
      used = true;
      i++;
    }
    if (pendingKind === 'add' && current !== null) {
      // "साढ़े आठ" with no multiplier → 8.5
      current += pending;
      pendingKind = null;
    }
    if (pendingKind === 'frac' && current === null && total === 0) {
      total = pending;
    }
    const value = total + (current ?? 0);
    if (used && i > start && (value > 0 || toks.slice(start, i).some((t) => tokenValue(t) === 0))) {
      found.push({ value, start, end: i });
    } else if (i === start) {
      i++;
    }
  }
  return found;
}

const DAY_WORDS = ['दिन', 'दिवस', 'दिनों', 'din', 'dino', 'days', 'day', 'divas', 'dinwa'].map(key);
const WEEK_WORDS = ['हफ्ते', 'हफ़्ते', 'हफ्ता', 'हफ़्ता', 'हफ़्तों', 'सप्ताह', 'आठवडे', 'आठवड्यांपासून', 'आठवडा', 'आठवड्यां', 'hafte', 'hafta', 'week', 'weeks', 'saptah', 'athavde', 'athavda'].map(key);
const MONTH_WORDS = ['महीना', 'महीने', 'महिना', 'महिने', 'महिन्यांपासून', 'महिन्यां', 'mahina', 'mahine', 'month', 'months', 'mahinwa'].map(key);
const YEAR_WORDS = ['साल', 'वर्ष', 'बरस', 'saal', 'sal', 'year', 'years', 'varsh'].map(key);

function unitOf(tok) {
  const n = norm(tok);
  const starts = (list) => list.some((w) => n === w || (w.length >= 4 && n.startsWith(w)));
  if (starts(DAY_WORDS)) return 1;
  if (starts(WEEK_WORDS)) return 7;
  if (starts(MONTH_WORDS)) return 30;
  if (starts(YEAR_WORDS)) return 365;
  return null;
}

/**
 * A duration in days: "do hafte" → 14, "तीन महीने" → 90, "पंधरा दिवस" → 15, "हफ्ते भर" → 7.
 * Returns { days, start, end } or null.
 */
export function findDuration(text) {
  const toks = Array.isArray(text) ? text : tokens(text);
  for (const num of findNumbers(toks)) {
    const unit = toks[num.end] !== undefined ? unitOf(toks[num.end]) : null;
    if (unit) return { days: Math.round(num.value * unit), start: num.start, end: num.end + 1 };
  }
  // A unit with no number: "महीने भर", "हफ्ते से" → one of it.
  for (let i = 0; i < toks.length; i++) {
    const unit = unitOf(toks[i]);
    if (unit && unit > 1) return { days: unit, start: i, end: i + 1 };
  }
  return null;
}

const MONEY_WORDS = ['रुपये', 'रुपए', 'रुपया', 'रूपये', 'रुपयांचा', 'रुपये', 'रुपय', 'rupaye', 'rupees', 'rupee', 'rupaya', 'rs', 'inr', 'paisa', 'paise', 'पैसे', 'पैसा', 'मजदूरी', 'मज़दूरी', 'रोज़', 'रोज', 'दिहाड़ी', 'हजेरी'].map(key);

/**
 * Money amount in rupees. Prefers a number next to a money word ("800 रुपये", "₹800"),
 * then the largest plausible number that is not a duration.
 */
export function findMoney(text, { exclude = [] } = {}) {
  const toks = Array.isArray(text) ? text : tokens(text);
  const nums = findNumbers(toks).filter((n) => !exclude.some((e) => n.start < e.end && n.end > e.start));
  const durationUnits = nums.filter((n) => toks[n.end] && unitOf(toks[n.end]));
  const candidates = nums.filter((n) => !durationUnits.includes(n));
  const nearMoney = candidates.find((n) => {
    const after = toks[n.end] && norm(toks[n.end]);
    const before = n.start > 0 && norm(toks[n.start - 1]);
    return MONEY_WORDS.some((m) => m === after || m === before || (after && after.startsWith(m) && m.length >= 4));
  });
  if (nearMoney) return { value: nearMoney.value, start: nearMoney.start, end: nearMoney.end, confidence: 0.95 };
  const plausible = candidates.filter((n) => n.value >= 50).sort((a, b) => b.value - a.value)[0];
  if (plausible) return { value: plausible.value, start: plausible.start, end: plausible.end, confidence: 0.75 };
  return null;
}

// Spoken phone digits: "नौ आठ सात..." or "98765 43210" or "डबल सात".
const REPEATS = new Map([['double', 2], ['dabal', 2], ['dubal', 2], ['triple', 3], ['tripal', 3], ['tribal', 3]].map(([w, v]) => [norm(w), v]));
REPEATS.set(key('डबल'), 2);
REPEATS.set(key('ट्रिपल'), 3);

/** A 10-digit Indian mobile number, or the digits heard so far. */
export function findPhone(text) {
  const toks = Array.isArray(text) ? text : tokens(text);
  let digits = '';
  let repeat = 1;
  for (const tok of toks) {
    const n = norm(tok);
    if (REPEATS.has(n)) {
      repeat = REPEATS.get(n);
      continue;
    }
    if (/^\d+$/.test(tok)) {
      digits += tok.length === 1 ? tok.repeat(repeat) : tok;
      repeat = 1;
      continue;
    }
    const v = tokenValue(tok);
    if (v !== null && v >= 0 && v <= 9 && Number.isInteger(v)) {
      digits += String(v).repeat(repeat);
      repeat = 1;
    } else if (v !== null && v >= 10 && v <= 99 && Number.isInteger(v)) {
      // People read numbers in pairs: "अट्ठानवे सत्तर ..."
      digits += String(v);
      repeat = 1;
    }
  }
  digits = digits.replace(/^(91|0)(?=\d{10}$)/, '');
  const valid = /^[6-9]\d{9}$/.test(digits);
  return { digits, valid };
}
