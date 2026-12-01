// Understanding what a worker or contractor said: the intent, yes/no, corrections ("naam galat
// hai") and the fields each voice flow needs, each with a 0..1 confidence. The voice flows only
// fill a field at confidence >= 0.7 (CONFIDENCE_THRESHOLD) and otherwise ask for that field again;
// nothing is guessed.
//
// Works on Hindi, Marathi and Bhojpuri in Devanagari or Latin script, and mixtures of them
// (Hinglish, Hindi-Marathi), by transliterating everything to Latin and comparing normalised words.
import { norm, similarity, sameWord, titleCase, tokens, toLatin } from './translit.js';
import { findDuration, findMoney, findNumbers, findPhone } from './numbers.js';

export const CONFIDENCE_THRESHOLD = 0.7;

export const INTENTS = ['register', 'attendance', 'complaint', 'schemes', 'record'];

export const CATEGORIES = ['Naka Worker', 'Electrician', 'Plumber', 'Carpenter', 'Mason', 'Painter'];

const k = (phrase) => tokens(phrase).map(norm);
const list = (...phrases) => phrases.map(k);

// ---- Lexicons --------------------------------------------------------------------------------
// Phrases are matched as contiguous word sequences (allowing small spelling differences).

const INTENT_PHRASES = {
  register: {
    strong: list(
      'रजिस्टर', 'रजिस्ट्रेशन', 'register', 'registration', 'पंजीकरण', 'panjikaran', 'नोंदणी', 'नोंद',
      'enrol', 'enroll', 'नया मजदूर', 'नया मज़दूर', 'नया आदमी', 'नवीन कामगार', 'नया कारीगर', 'naya majdoor',
      'पहचान बनाओ', 'पहचान बनाइए', 'पहचान बनवाना', 'आईडी बनाओ', 'id banao', 'कार्ड बनाओ', 'नाम लिखो',
      'नाम लिखिए', 'नाम जोड़ो', 'naam likho', 'नाव नोंदवा', 'नया बा', 'नयका'
    ),
    weak: list('नया', 'naya', 'नवीन', 'नयका', 'जोड़ो', 'जोड़ना'),
  },
  attendance: {
    strong: list(
      'हाजिरी', 'हाज़िरी', 'हाजरी', 'हजेरी', 'हजिरी', 'hajri', 'hazri', 'haziri', 'hajiri', 'attendance',
      'अटेंडेंस', 'उपस्थिति', 'हाजरी लावा', 'हजेरी लावा', 'हाजिरी लगाओ', 'हाजिरी लगावा', 'present लगाओ'
    ),
    weak: list('आए', 'आये', 'आया', 'aaye', 'present', 'हाजिर', 'हाज़िर', 'आले', 'आइल'),
  },
  complaint: {
    strong: list(
      'शिकायत', 'shikayat', 'complaint', 'कंप्लेंट', 'कम्प्लेंट', 'तक्रार', 'takrar', 'शिकायत करनी',
      'पैसा नहीं मिला', 'पैसे नहीं मिले', 'पैसा नहीं दिया', 'पैसे नहीं दिए', 'paisa nahi mila',
      'पेमेंट नहीं', 'payment nahi', 'मजदूरी नहीं मिली', 'मज़दूरी नहीं मिली', 'पगार मिळाला नाही',
      'पैसे मिळाले नाहीत', 'पैसे दिले नाहीत', 'पैसा ना मिलल', 'पइसा ना मिलल', 'paisa na milal',
      'पैसा ना देलस', 'पइसा ना देलक', 'मजूरी ना मिलल', 'बकाया', 'बाकी पैसा', 'baki paisa'
    ),
    weak: list('ठेकेदार', 'thekedar', 'ठेकेदारने', 'मालिक', 'बाकी', 'baki', 'नहीं दिया', 'ना देलस'),
  },
  schemes: {
    strong: list(
      'योजना', 'yojana', 'scheme', 'स्कीम', 'bocw', 'बीओसीडब्ल्यू', 'बी ओ सी डब्ल्यू', 'बोकव', 'pmsby',
      'आयुष्मान', 'ayushman', 'बीमा', 'bima', 'विमा', 'पेंशन', 'pension', 'सरकारी योजना', 'लेबर कार्ड',
      'श्रमिक कार्ड', 'ई श्रम', 'e shram', 'eshram', 'बांधकाम कामगार', 'कल्याण'
    ),
    weak: list('सरकारी', 'sarkari', 'लाभ', 'फायदा', 'मदद', 'इलाज', 'हॉस्पिटल'),
  },
  record: {
    strong: list(
      'रिकॉर्ड', 'रेकॉर्ड', 'रिकार्ड', 'record', 'मेरा रिकॉर्ड', 'mera record', 'माझा रेकॉर्ड', 'हमार रिकॉर्ड',
      'हमरा रिकॉर्ड', 'हिसाब', 'hisab', 'hisaab', 'मेरा हिसाब', 'हिशोब', 'कितने दिन काम', 'कितनी कमाई',
      'मेरी कमाई', 'kitna kamaya', 'माझी कमाई', 'हमार कमाई'
    ),
    weak: list('दिखाओ', 'दिखाइए', 'dikhao', 'दाखवा', 'देखाव', 'कमाई', 'kamai'),
  },
};

const YES = list(
  'हाँ', 'हां', 'हा', 'haan', 'han', 'ha', 'हाँजी', 'हांजी', 'जी हाँ', 'जी', 'ji', 'हो', 'होय', 'हव', 'हँ', 'yes',
  'ok', 'okay', 'ओके', 'ठीक', 'ठीक है', 'theek', 'thik', 'सही', 'sahi', 'सही है', 'बिल्कुल', 'बिलकुल',
  'bilkul', 'हाँ सही', 'कर दो', 'कर दीजिए', 'सेव करो', 'save', 'सेव', 'बरोबर', 'चालेल', 'ठीक बा', 'हँ ठीक'
);
const NO = list(
  'नहीं', 'नही', 'nahi', 'nahin', 'ना', 'na', 'नको', 'नाही', 'no', 'नो', 'मत', 'गलत', 'galat', 'ग़लत', 'चुकीचे',
  'चूक', 'चुकीचं', 'ना बा', 'नइखे', 'रद्द', 'cancel'
);
const WRONG = list(
  'गलत', 'galat', 'ग़लत', 'चुकीचे', 'चुकीचं', 'चूक', 'बदलो', 'badlo', 'बदलना', 'बदला', 'change', 'सही नहीं',
  'ठीक नहीं', 'बरोबर नाही', 'गलत बा', 'सुधारो', 'सुधार'
);
const NONE = list(
  'कोई नहीं', 'कहीं नहीं', 'कुछ नहीं', 'नहीं है', 'nahi hai', 'koi nahi', 'नाही', 'कोणी नाही', 'कुठे नाही',
  'नइखे', 'ना बा', 'skip', 'छोड़ो', 'chhodo', 'पता नहीं', 'मालूम नहीं', 'माहीत नाही', 'फोन नहीं', 'phone nahi'
);
const COMMANDS = {
  cancel: list('रुको', 'रुकिए', 'बंद करो', 'cancel', 'रद्द करो', 'थांबा', 'stop', 'छोड़ दो', 'रहे दो', 'बस करो'),
  repeat: list('फिर से', 'दोबारा बोलो', 'dobara', 'repeat', 'पुन्हा सांगा', 'फेर से', 'समझ नहीं आया', 'क्या बोला'),
  help: list('मदद', 'help', 'हेल्प', 'क्या कर सकते', 'मदत'),
};

// Field names people use when correcting a read-back ("naam galat hai").
const FIELD_WORDS = {
  name: list('नाम', 'naam', 'नाव', 'नांव', 'name', 'नउवा'),
  names: list('नाम', 'naam', 'नाव', 'name', 'लोग का नाम'),
  trade: list('काम', 'kaam', 'धंधा', 'trade', 'कारीगरी', 'हुनर', 'काम का प्रकार', 'skill'),
  pastSites: list('पुरानी साइट', 'पिछली साइट', 'पहले की साइट', 'साइट', 'site', 'जगह', 'past site'),
  phone: list('फोन', 'फ़ोन', 'phone', 'मोबाइल', 'mobile', 'नंबर', 'number', 'नम्बर'),
  site: list('साइट', 'site', 'जगह', 'प्रोजेक्ट', 'project'),
  date: list('तारीख', 'तारीख़', 'tarikh', 'tareekh', 'date', 'डेट', 'दिनांक', 'दिन', 'तारीख बदलो'),
  count: list('गिनती', 'संख्या', 'count', 'कितने लोग', 'लोग', 'log', 'लोक', 'जण', 'आदमी'),
  wage: list('मजदूरी', 'मज़दूरी', 'wage', 'रेट', 'rate', 'दिहाड़ी', 'पैसा', 'पैसे', 'रुपये', 'मजुरी', 'हजेरी रेट'),
  amount: list('पैसा', 'पैसे', 'रकम', 'amount', 'रुपये', 'बकाया'),
  days: list('दिन', 'हफ्ते', 'महीने', 'कब से', 'दिवस'),
};

const TRADES = {
  Mason: list('मिस्त्री', 'mistri', 'राज मिस्त्री', 'राजमिस्त्री', 'mason', 'मेसन', 'गवंडी', 'चिनाई', 'ईंट', 'प्लास्टर', 'plaster', 'टाइल', 'tile', 'कड़िया'),
  Electrician: list('बिजली', 'bijli', 'electrician', 'इलेक्ट्रीशियन', 'इलेक्ट्रिशियन', 'वायरिंग', 'wiring', 'वायरमन', 'wireman', 'इलेक्ट्रिक', 'लाइट'),
  Plumber: list('प्लंबर', 'प्लम्बर', 'plumber', 'नल', 'पाइप', 'pipe', 'पाइपलाइन', 'फिटिंग'),
  Carpenter: list('बढ़ई', 'बढई', 'badhai', 'कारपेंटर', 'carpenter', 'सुतार', 'sutar', 'फर्नीचर', 'लकड़ी', 'मिस्त्री लकड़ी'),
  Painter: list('पेंटर', 'painter', 'रंग', 'रंगाई', 'पुताई', 'रंगारी', 'पेंट', 'paint', 'कलर'),
  'Naka Worker': list('मजदूर', 'मज़दूर', 'majdoor', 'mazdoor', 'हेल्पर', 'helper', 'बेलदार', 'beldar', 'कुली', 'लेबर', 'labour', 'नाका', 'naka', 'मजूर', 'बिगारी', 'मजदूरी', 'कामगार'),
};

// Words that carry no name/site content.
const FILLERS = new Set(
  [
    'मेरा', 'मेरी', 'मेरे', 'मैं', 'मै', 'हूँ', 'हूं', 'है', 'हैं', 'था', 'थे', 'नाम', 'नाव', 'नांव', 'माझं', 'माझे', 'माझा',
    'माझी', 'मी', 'आहे', 'आहेत', 'होते', 'हमार', 'हमरा', 'हमर', 'हम', 'बा', 'बाटे', 'बानी', 'ह', 'जी', 'तो', 'यह',
    'ये', 'वो', 'इसका', 'उसका', 'इनका', 'का', 'की', 'के', 'को', 'से', 'में', 'पर', 'ने', 'और', 'व', 'आणि', 'आ',
    'मध्ये', 'ला', 'चा', 'ची', 'चे', 'साइट', 'site', 'साईट', 'वाली', 'वाला', 'पे', 'पहले', 'पहिले', 'मैंने', 'किया',
    'करता', 'करती', 'काम', 'केले', 'केलं', 'कइनी', 'कइले', 'हाँ', 'हां', 'जी', 'ok', 'नमस्ते', 'भाई', 'साहब', 'सर',
    'बोलो', 'लिखो', 'लिखिए', 'करो', 'नया', 'नवीन', 'कामगार', 'मजदूर', 'मज़दूर', 'आज', 'आया', 'आए', 'आये', 'आयी',
    'आले', 'आइल', 'present', 'हाजिर', 'हाज़िर', 'हजर', 'भी', 'पण', 'सुद्धा', 'लोग', 'लोक', 'जण', 'naam', 'mera',
    'hai', 'main', 'hoon', 'hu', 'maza', 'aahe', 'hamar', 'aur', 'ani', 'aaye', 'aaya', 'aya', 'sab', 'log', 'ka',
    'ki', 'ke', 'se', 'me', 'par', 'pe', 'and', 'is', 'my', 'name', 'the', 'था', 'थी', 'रहा', 'रहे', 'वहाँ', 'वहां',
    'तिथे', 'उहाँ', 'ओहिजा', 'एगो', 'एक',
  ].map((w) => norm(toLatin(w)))
);
const CONJUNCTIONS = new Set(['और', 'aur', 'व', 'va', 'आणि', 'ani', 'आ', 'and', 'तथा', 'एवं', 'अउर', 'संग', 'भी'].map((w) => norm(toLatin(w))));
const ALL_WORDS = list('सब', 'सभी', 'सबलोग', 'सब लोग', 'सगळे', 'सगळे आले', 'सबे', 'सब आए', 'पूरी टीम', 'sab', 'sabhi', 'all', 'everyone');
const PEOPLE_UNITS = ['लोग', 'लोगों', 'log', 'लोक', 'जण', 'जणं', 'आदमी', 'मजदूर', 'मज़दूर', 'मजूर', 'कामगार', 'workers', 'worker', 'people', 'लोगन', 'आदमी', 'बंदे', 'जने', 'jan', 'jane'].map((w) => norm(toLatin(w)));
const GENERIC_SITE_WORDS = new Set(['site', 'sait', 'project', 'tower', 'towers', 'phase', 'plot', 'building', 'wali', 'vala', 'vali', 'sait', 'saait', 'saeet', 'the', 'and'].map(norm));

const WEEKDAYS = [
  list('रविवार', 'इतवार', 'sunday', 'ravivar', 'itvar', 'एतवार'),
  list('सोमवार', 'monday', 'somvar'),
  list('मंगलवार', 'मंगळवार', 'tuesday', 'mangalvar'),
  list('बुधवार', 'wednesday', 'budhvar'),
  list('गुरुवार', 'बृहस्पतिवार', 'वीरवार', 'thursday', 'guruvar'),
  list('शुक्रवार', 'friday', 'shukravar'),
  list('शनिवार', 'saturday', 'shanivar'),
];
const DATE_WORDS = {
  0: list('आज', 'aaj', 'aj', 'today', 'आजच', 'आजु'),
  1: list('कल', 'kal', 'काल', 'kaal', 'yesterday', 'बीते कल', 'कल वाला'),
  2: list('परसों', 'parson', 'परवा', 'parva', 'परसो'),
};
const DATE_SUFFIX = list('तारीख', 'तारीख़', 'tarikh', 'tareekh', 'तारखेला', 'तारीख को', 'date', 'डेट');

// ---- Matching helpers --------------------------------------------------------------------------

function matchPhrase(words, phrase) {
  outer: for (let i = 0; i + phrase.length <= words.length; i++) {
    for (let j = 0; j < phrase.length; j++) if (!sameWord(words[i + j], phrase[j])) continue outer;
    return { start: i, end: i + phrase.length };
  }
  return null;
}
const hasAny = (words, phrases) => phrases.some((p) => matchPhrase(words, p));
const firstMatch = (words, phrases) => {
  let best = null;
  for (const p of phrases) {
    const m = matchPhrase(words, p);
    if (m && (!best || m.start < best.start)) best = m;
  }
  return best;
};

/** Words of the transcript with their Latin/normalised forms, kept in step with each other. */
function analyse(transcript) {
  const words = [];
  for (const orig of String(transcript).split(/[\s,.।!?;:"'()]+/).filter(Boolean)) {
    for (const lat of tokens(orig)) words.push({ orig: tokens(orig).length === 1 ? orig : lat, lat, n: norm(lat) });
  }
  return words;
}

/** Display form of a spoken name: "रमेश" → "Ramesh", "सुरेश कुमार" → "Suresh Kumar". */
function prettyName(latWords) {
  return titleCase(
    latWords
      .map((w) => w.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/(.)\1+/g, '$1$1').replace(/a$/, (m, off, s) => (s.length > 3 ? 'a' : m)))
      .join(' ')
  );
}

// ---- Field extractors --------------------------------------------------------------------------

export function detectIntent(words) {
  const n = words.map((w) => w.n);
  const scores = {};
  for (const [intent, { strong, weak }] of Object.entries(INTENT_PHRASES)) {
    let score = 0;
    for (const p of strong) if (matchPhrase(n, p)) score = Math.max(score, p.length > 1 ? 0.95 : 0.9);
    if (!score) for (const p of weak) if (matchPhrase(n, p)) score = Math.max(score, 0.55);
    if (score) scores[intent] = score;
  }
  // "पैसा ... नहीं ... मिला" in any order is a wage complaint.
  // Recognisers often write amounts as "₹800", which transliterates to "rs 800".
  const money = hasAny(n, list('रुपये', 'रुपए', 'रुपया', 'रूपये', 'rupaye', 'rupees', 'rupaya', 'rs', 'पैसा', 'पैसे', 'पइसा', 'paisa', 'paise', 'मजदूरी', 'मज़दूरी', 'मजूरी', 'पगार', 'payment', 'पेमेंट', 'दिहाड़ी', 'वेतन'));
  const neg = hasAny(n, list('नहीं', 'नही', 'ना', 'नाही', 'नाहीत', 'nahi', 'na', 'नइखे', 'बाकी', 'baki', 'रोका', 'काटा', 'कम'));
  const got = hasAny(n, list('मिला', 'मिले', 'मिली', 'मिलल', 'मिळाले', 'मिळाला', 'दिया', 'दिए', 'देलस', 'देलक', 'दिले', 'mila', 'milal', 'diya', 'बाकी', 'baki', 'रोका', 'काटा'));
  if (money && neg && got) scores.complaint = Math.max(scores.complaint || 0, 0.9);
  // "आज लोढा साइट पर काम किया": a worker's own day of work (unless it is a wage complaint).
  const worked = hasAny(n, list('काम किया', 'काम करी', 'काम कियो', 'kaam kiya', 'kam kiya', 'काम केले', 'काम केलं', 'kaam kela', 'काम कइलीं', 'काम कइनी', 'काम कइली', 'काम पर था', 'काम पर गया', 'कामावर होतो', 'कामावर गेलो'));
  if (worked && !scores.complaint) scores.attendance = Math.max(scores.attendance || 0, 0.9);

  // "आज तीन लोग आए", "बारा लोक आले": a head count with "came" is an attendance sheet.
  const lat = words.map((w) => w.lat);
  const headCount = findNumbers(lat).some((x) => lat[x.end] && PEOPLE_UNITS.includes(norm(lat[x.end])));
  const came = hasAny(n, list('आए', 'आये', 'आया', 'आले', 'आइल', 'आइलन', 'aaye', 'aye', 'aale', 'present', 'हाजिर', 'हाज़िर', 'काम पर', 'कामावर'));
  if (headCount && came && !scores.complaint) scores.attendance = Math.max(scores.attendance || 0, 0.9);

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const [intent, score] = ranked[0];
  // Two intents equally likely: not sure enough to pick.
  const tie = ranked[1] && ranked[1][1] >= score - 0.05;
  return { value: intent, confidence: tie ? Math.min(score, 0.6) : score };
}

export function detectYesNo(words) {
  const n = words.map((w) => w.n);
  const yes = firstMatch(n, YES);
  const no = firstMatch(n, NO);
  if (yes && !no) return true;
  if (no && !yes) return false;
  if (yes && no) {
    // "नहीं, सही है" → yes ("no, it is right"); "हाँ गलत है" → no. The later word decides,
    // except that a "wrong" word always means no.
    if (hasAny(n, WRONG)) return false;
    return yes.start > no.start;
  }
  return null;
}

/** Which field the speaker says is wrong in a read-back, e.g. "naam galat hai" → "name". */
export function detectCorrection(words, fields) {
  const n = words.map((w) => w.n);
  if (!hasAny(n, WRONG) && !hasAny(n, list('नहीं', 'nahi', 'नाही'))) return null;
  return detectField(words, fields);
}

/** Which of `fields` the speaker named ("नाम", "फ़ोन नंबर", "पुरानी साइट"...). */
export function detectField(words, fields) {
  const n = words.map((w) => w.n);
  let best = null;
  for (const field of fields) {
    const m = firstMatch(n, FIELD_WORDS[field] || []);
    // Prefer the longest, then earliest, field phrase ("पुरानी साइट" over "साइट").
    if (m && (!best || m.end - m.start > best.len || (m.end - m.start === best.len && m.start < best.start))) {
      best = { field, start: m.start, len: m.end - m.start };
    }
  }
  return best ? best.field : null;
}

export function detectCommand(words) {
  const n = words.map((w) => w.n);
  for (const [cmd, phrases] of Object.entries(COMMANDS)) if (hasAny(n, phrases)) return cmd;
  return null;
}

const isNone = (words) => hasAny(words.map((w) => w.n), NONE);

/** Content words: not fillers, not numbers. */
function contentWords(words) {
  const nums = new Set();
  for (const num of findNumbers(words.map((w) => w.lat))) for (let i = num.start; i < num.end; i++) nums.add(i);
  return words.filter((w, i) => !FILLERS.has(w.n) && !nums.has(i) && /[a-z]/.test(w.lat));
}

export function extractName(words, { expected = false } = {}) {
  const n = words.map((w) => w.n);
  // "मेरा नाम X है" / "नाव X आहे" / "हमार नाम X ह" / "X नाम है": take what follows "नाम".
  const nameWord = firstMatch(n, list('नाम', 'नाव', 'नांव', 'naam', 'name'));
  let candidates = nameWord ? words.slice(nameWord.end) : words;
  candidates = contentWords(candidates);
  if (nameWord && !candidates.length) candidates = contentWords(words.slice(0, nameWord.start));
  // Drop trailing trade/intent words ("रमेश मिस्त्री" → name Ramesh, trade Mason).
  const tradeWords = new Set(Object.values(TRADES).flat().filter((p) => p.length === 1).map((p) => p[0]));
  candidates = candidates.filter((w) => !tradeWords.has(w.n) && !INTENT_PHRASES.register.weak.some((p) => p[0] === w.n));
  if (!candidates.length) return null;
  const picked = candidates.slice(0, 3);
  let confidence = nameWord ? 0.92 : expected ? 0.85 : 0.6;
  if (candidates.length > 3) confidence -= 0.3; // a sentence, not a name
  if (!nameWord && words.length > 5) confidence -= 0.35;
  if (picked.some((w) => w.lat.length < 2)) confidence -= 0.3;
  return {
    value: prettyName(picked.map((w) => w.lat)),
    spoken: picked.map((w) => w.orig).join(' '),
    confidence: Math.max(0, Math.min(1, confidence)),
  };
}

export function extractTrade(words, { expected = false } = {}) {
  const n = words.map((w) => w.n);
  const hits = [];
  for (const [category, phrases] of Object.entries(TRADES)) {
    const m = firstMatch(n, phrases);
    if (m) hits.push({ category, m });
  }
  if (!hits.length) return null;
  // Skilled trades win over the generic "मजदूर" when both are said.
  const skilled = hits.filter((h) => h.category !== 'Naka Worker');
  // "नया मजदूर रजिस्टर करो": here मजदूर means "a worker", not the trade. Only take the generic
  // trade when the trade was what we asked for.
  if (!skilled.length && !expected) return null;
  const pick = skilled[0] || hits[0];
  const confidence = skilled.length > 1 ? 0.55 : 0.92;
  return { value: pick.category, confidence };
}

function splitOnConjunctions(words) {
  const parts = [];
  let cur = [];
  for (const w of words) {
    if (CONJUNCTIONS.has(w.n)) {
      if (cur.length) parts.push(cur);
      cur = [];
    } else cur.push(w);
  }
  if (cur.length) parts.push(cur);
  return parts;
}

export function extractPastSites(words) {
  if (isNone(words)) return { value: [], spoken: [], confidence: 0.9 };
  const sites = splitOnConjunctions(words)
    .map((part) => contentWords(part).filter((w) => !GENERIC_SITE_WORDS.has(w.n)))
    .filter((part) => part.length)
    .slice(0, 5);
  if (!sites.length) return null;
  return {
    value: sites.map((s) => prettyName(s.map((w) => w.lat))),
    spoken: sites.map((s) => s.map((w) => w.orig).join(' ')),
    confidence: sites.some((s) => s.length > 4) ? 0.6 : 0.85,
  };
}

export function extractPhone(words, { expected = false } = {}) {
  if (expected && isNone(words) && !findNumbers(words.map((w) => w.lat)).length) {
    return { value: null, none: true, confidence: 0.9 };
  }
  const { digits, valid } = findPhone(words.map((w) => w.lat));
  if (!digits) return null;
  if (valid) return { value: digits, confidence: 0.95 };
  // Some digits heard but not a valid mobile number: ask again rather than guess.
  return { value: digits, confidence: digits.length >= 8 ? 0.4 : 0.2, partial: true };
}

function istToday(now) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  return new Date(`${ymd}T00:00:00.000Z`);
}
const isoDay = (d) => d.toISOString().slice(0, 10);
const addDays = (d, days) => new Date(d.getTime() + days * 86400000);

export function extractDate(words, { now = new Date() } = {}) {
  const n = words.map((w) => w.n);
  const today = istToday(now);
  for (const [ago, phrases] of Object.entries(DATE_WORDS)) {
    if (hasAny(n, phrases)) {
      // Hindi "कल" is both yesterday and tomorrow; attendance is for the past, so yesterday.
      return { value: isoDay(addDays(today, -Number(ago))), confidence: ago === '1' ? 0.85 : 0.95 };
    }
  }
  for (let wd = 0; wd < 7; wd++) {
    if (hasAny(n, WEEKDAYS[wd])) {
      const diff = (today.getUTCDay() - wd + 7) % 7;
      return { value: isoDay(addDays(today, -diff)), confidence: 0.9 };
    }
  }
  // "15 तारीख" / "पंद्रह तारीख"
  const suffix = firstMatch(n, DATE_SUFFIX);
  const nums = findNumbers(words.map((w) => w.lat));
  const day = suffix ? nums.find((x) => x.end === suffix.start) : null;
  if (day && day.value >= 1 && day.value <= 31) {
    let d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), day.value));
    if (d > today) d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, day.value));
    return { value: isoDay(d), confidence: 0.9 };
  }
  return null;
}

export function extractCount(words, { expected = false } = {}) {
  const lat = words.map((w) => w.lat);
  const nums = findNumbers(lat);
  const withUnit = nums.find((x) => lat[x.end] && PEOPLE_UNITS.includes(norm(lat[x.end])));
  if (withUnit && withUnit.value >= 1 && withUnit.value <= 500) return { value: withUnit.value, confidence: 0.95, span: withUnit };
  if (expected) {
    const small = nums.filter((x) => x.value >= 1 && x.value <= 500 && Number.isInteger(x.value));
    if (small.length === 1) return { value: small[0].value, confidence: 0.88, span: small[0] };
    if (small.length > 1) return { value: small[0].value, confidence: 0.45, span: small[0] };
  }
  return null;
}

export function extractWage(words, { expected = false, exclude = [] } = {}) {
  const money = findMoney(words.map((w) => w.lat), { exclude });
  if (!money) return null;
  if (money.value < 100 || money.value > 5000) return { value: money.value, confidence: 0.4 };
  return { value: money.value, confidence: expected ? Math.max(money.confidence, 0.9) : money.confidence };
}

/** Best match of `spoken` words against names like "Lodha Palava" (0..1). */
function nameScore(spokenWords, candidate) {
  const cand = tokens(candidate).map(norm).filter((w) => !GENERIC_SITE_WORDS.has(w));
  const said = spokenWords.map((w) => w.n).filter((w) => !GENERIC_SITE_WORDS.has(w));
  if (!cand.length || !said.length) return 0;
  // Each candidate word's best similarity to anything said; the strongest word counts most.
  const per = cand.map((c) => Math.max(...said.map((s) => similarity(s, c))));
  const best = Math.max(...per);
  const avg = per.reduce((a, b) => a + b, 0) / per.length;
  return 0.85 * best + 0.15 * avg;
}

export function extractSite(words, sites = []) {
  if (!sites.length) return null;
  const said = contentWords(words);
  if (!said.length) return null;
  const scored = sites.map((s) => ({ site: s, score: nameScore(said, s.name) })).sort((a, b) => b.score - a.score);
  const [top, second] = scored;
  if (!top || top.score < 0.5) return null;
  let confidence = top.score;
  if (second && second.score > top.score - 0.1) confidence = Math.min(confidence, 0.6); // two sites sound alike
  return { value: top.site.id, label: top.site.name, confidence: Math.min(0.97, confidence) };
}

/**
 * Names said for attendance, matched against the site's workers.
 * "रमेश, सुरेश और महेश आए" → matched [Ramesh, Suresh], unknown [Mahesh].
 */
export function extractNames(words, workers = []) {
  const n = words.map((w) => w.n);
  if (hasAny(n, ALL_WORDS)) {
    return { all: true, matched: workers.map((w) => ({ ...w, score: 1 })), unknown: [], confidence: 0.9 };
  }
  const parts = [];
  for (const part of splitOnConjunctions(words)) {
    const content = contentWords(part);
    // Without "और", a run of single names: "रमेश सुरेश महेश". Pair a name with the next word
    // only when together they match a worker better than alone ("सुरेश कुमार").
    let i = 0;
    while (i < content.length) {
      const one = [content[i]];
      const two = content.slice(i, i + 2);
      const bestOne = Math.max(0, ...workers.map((w) => nameScore(one, w.name)));
      const bestTwo = two.length === 2 ? Math.max(0, ...workers.map((w) => nameScore(two, w.name))) : 0;
      if (two.length === 2 && bestTwo > bestOne + 0.05 && bestTwo >= 0.8) {
        parts.push(two);
        i += 2;
      } else {
        parts.push(one);
        i += 1;
      }
    }
  }
  const matched = [];
  const unknown = [];
  for (const part of parts) {
    const scored = workers
      .map((w) => ({ w, score: Math.max(nameScore(part, w.name), similarity(part[0].n, norm(tokens(w.name)[0] || ''))) }))
      .sort((a, b) => b.score - a.score);
    const top = scored[0];
    if (top && top.score >= 0.75 && !matched.some((m) => m.id === top.w.id)) {
      const ambiguous = scored[1] && scored[1].score >= top.score - 0.05;
      matched.push({ ...top.w, score: ambiguous ? Math.min(top.score, 0.6) : top.score, said: part.map((w) => w.orig).join(' ') });
    } else if (!matched.some((m) => m.said === part.map((w) => w.orig).join(' '))) {
      // Not a confident match: ask "X naya hai?" rather than guess which worker was meant.
      unknown.push({
        name: prettyName(part.map((w) => w.lat)),
        spoken: part.map((w) => w.orig).join(' '),
        ...(top && top.score >= 0.6 && { closest: top.w.name }),
      });
    }
  }
  if (!matched.length && !unknown.length) return null;
  const confidence = matched.length ? Math.min(...matched.map((m) => m.score)) : 0.8;
  return { all: false, matched, unknown, confidence };
}

/** Site/contractor a complaint is about, matched against the worker's own employments. */
export function extractEmployment(words, employments = []) {
  if (!employments.length) return null;
  const said = contentWords(words);
  if (!said.length) return employments.length === 1 ? { value: employments[0].id, label: employments[0].label, confidence: 0.75, implied: true } : null;
  const scored = employments
    .map((e) => ({ e, score: Math.max(nameScore(said, e.siteName || ''), nameScore(said, e.contractorName || '')) }))
    .sort((a, b) => b.score - a.score);
  const top = scored[0];
  if (top && top.score >= 0.75 && !(scored[1] && scored[1].score > top.score - 0.1)) {
    return { value: top.e.id, label: top.e.label, confidence: top.score };
  }
  if (employments.length === 1) return { value: employments[0].id, label: employments[0].label, confidence: 0.75, implied: true };
  return null;
}

// Fields that are naturally said together with the one asked for.
const RELATED = {
  count: ['names', 'wage'],
  names: ['count'],
  site: ['date', 'count', 'wage'],
  date: ['count', 'wage'],
  amount: ['days', 'employment'],
  days: ['amount', 'employment'],
};

// ---- Entry point -----------------------------------------------------------------------------

const FLOW_FIELDS = {
  register: ['name', 'trade', 'pastSites', 'phone'],
  attendance: ['site', 'date', 'count', 'names', 'wage'],
  complaint: ['amount', 'days', 'employment'],
  workday: ['employment', 'date'],
  schemes: [],
  record: [],
};

/** Whether the audio was probably noise: nothing, or nothing word-like, was recognised. */
export function looksLikeNoise(transcript, languageProbability) {
  const letters = (String(transcript).match(/[\p{L}\p{M}\p{N}]/gu) || []).length;
  if (letters < 2) return true;
  if (typeof languageProbability === 'number' && languageProbability < 0.3 && letters < 12) return true;
  // Recognisers hallucinate on steady noise, typically one short word repeated ("हाँ हाँ हाँ").
  // A real answer is "हाँ" or "हाँ, सही है", not the same word three times over.
  const words = String(transcript).toLowerCase().split(/[\s,.।!?]+/).filter(Boolean);
  if (words.length >= 3 && new Set(words).size === 1) return true;
  return false;
}

/**
 * Everything the voice flows need from one utterance.
 *
 * @param {string} transcript
 * @param {object} opts
 * @param {string} [opts.flow]   active flow (register, attendance, complaint, schemes, record)
 * @param {string} [opts.expect] field the last prompt asked for, or "confirm" / "intent" / "yesno"
 * @param {object} [opts.context] { sites:[{id,name}], workers:[{id,name}], employments:[{id,label,siteName,contractorName}] }
 * @param {number} [opts.languageProbability] from the speech recogniser
 */
export function understand(transcript, { flow = null, expect = null, context = {}, languageProbability, now } = {}) {
  const words = analyse(transcript);
  const result = {
    transcript: String(transcript || '').trim(),
    latin: words.map((w) => w.lat).join(' '),
    noise: looksLikeNoise(transcript, languageProbability),
    intent: null,
    yes: null,
    correction: null,
    command: null,
    fields: {},
  };
  if (result.noise) return result;

  result.command = detectCommand(words);
  result.intent = detectIntent(words);
  result.yes = detectYesNo(words);
  const fieldsOfFlow = FLOW_FIELDS[flow] || [];
  if (expect === 'confirm' || expect === 'yesno') {
    result.correction = detectCorrection(words, fieldsOfFlow);
    if (result.correction) result.yes = false;
  }
  if (expect === 'whichField') {
    // Answer to "kya galat hai?": just the field's name, no "galat" needed.
    result.correction = detectField(words, flow === 'register' ? [...fieldsOfFlow, 'site'] : fieldsOfFlow);
    return result;
  }

  const f = result.fields;
  // A read-back answer is yes/no or a correction; it carries no field values.
  if (expect === 'confirm' || expect === 'yesno') return result;
  // While asking for one field, take only that field, except on the first, open-ended utterance
  // ("Lodha site, aaj, 12 log, 800 rupaye"), where every field said is taken.
  const open = !expect || expect === 'intent';
  const want = (field) => fieldsOfFlow.includes(field) && (open || expect === field || RELATED[expect]?.includes(field));
  const expected = (field) => expect === field;

  if (want('name') && (expected('name') || hasAny(words.map((w) => w.n), list('नाम', 'नाव', 'naam')))) {
    const name = extractName(words, { expected: expected('name') });
    if (name) f.name = name;
  }
  if (want('trade')) {
    const trade = extractTrade(words, { expected: expected('trade') });
    if (trade) f.trade = trade;
  }
  if (want('pastSites') && expected('pastSites')) {
    const sites = extractPastSites(words);
    if (sites) f.pastSites = sites;
  }
  if (want('phone') && (expected('phone') || findPhone(words.map((w) => w.lat)).valid)) {
    const phone = extractPhone(words, { expected: expected('phone') });
    if (phone) f.phone = phone;
  }
  if (want('site')) {
    const site = extractSite(words, context.sites);
    if (site) f.site = site;
  }
  if (want('date')) {
    const date = extractDate(words, { now });
    if (date) f.date = date;
  }
  if (want('count')) {
    const count = extractCount(words, { expected: expected('count') });
    if (count) {
      f.count = { value: count.value, confidence: count.confidence };
      if (want('wage')) {
        const wage = extractWage(words, { expected: expected('wage'), exclude: [count.span] });
        if (wage) f.wage = wage;
      }
    }
  }
  if (want('wage') && !f.wage && (expected('wage') || !expected('count'))) {
    const wage = extractWage(words, { expected: expected('wage') });
    if (wage) f.wage = wage;
  }
  // Names only when asked for (or said with the count): in an opening sentence, leftover words like
  // the site name would otherwise be taken for people.
  if (want('names') && (expected('names') || expected('count'))) {
    const names = extractNames(words, context.workers);
    if (names) f.names = names;
  }
  if (flow === 'workday') {
    const employment = extractEmployment(words, context.employments);
    if (employment) f.employment = employment;
  }
  if (flow === 'complaint') {
    const duration = findDuration(words.map((w) => w.lat));
    if (duration) f.days = { value: duration.days, confidence: 0.92 };
    const money = findMoney(words.map((w) => w.lat), { exclude: duration ? [duration] : [] });
    if (money) f.amount = { value: money.value, confidence: expected('amount') ? Math.max(money.confidence, 0.9) : money.confidence };
    else if (expected('amount') && isNone(words)) f.amount = { value: null, none: true, confidence: 0.9 };
    const employment = extractEmployment(words, context.employments);
    if (employment) f.employment = employment;
  }
  return result;
}
