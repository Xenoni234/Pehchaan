// Devanagari → rough Latin, so one keyword list matches Hindi, Marathi, Bhojpuri and Hinglish
// transcripts alike ("पैसा नहीं मिला" and "paisa nahi mila" both become "paisa nahin mila").
// Then `norm` folds spelling variants (aa/a, ee/i, z/j, w/v, doubled letters) so matching is
// forgiving of how a word was written.

const CONSONANTS = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
};
// Consonant + nukta (़). ड़/ढ़ are written d/dh, as in names ("लोढ़ा" → Lodha, "बढ़ई" → badhai), so a
// recogniser that writes लोढ़ा and a site saved as "Lodha" still match.
const NUKTA = { क: 'k', ख: 'kh', ग: 'g', ज: 'z', ड: 'd', ढ: 'dh', फ: 'f', य: 'y' };
// Precomposed nukta letters.
const PRECOMPOSED = { 'क़': 'k', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'd', 'ढ़': 'dh', 'फ़': 'f', 'य़': 'y' };

const VOWELS = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e', ॲ: 'a',
};
const MATRAS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};
const VIRAMA = '्';
const NUKTA_SIGN = '़';
const DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

const isDevanagariLetter = (ch) => ch in CONSONANTS || ch in VOWELS || ch in PRECOMPOSED;

/** Transliterates Devanagari letters to Latin; other characters pass through unchanged. */
export function toLatin(text) {
  const chars = [...String(text ?? '').normalize('NFC')];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch in DIGITS) {
      out += DIGITS[ch];
      continue;
    }
    let base = null;
    if (ch in PRECOMPOSED) base = PRECOMPOSED[ch];
    else if (ch in CONSONANTS) {
      base = CONSONANTS[ch];
      if (chars[i + 1] === NUKTA_SIGN) {
        base = NUKTA[ch] ?? base;
        i++;
      }
    }
    if (base !== null) {
      const next = chars[i + 1];
      if (next === VIRAMA) {
        out += base;
        i++;
      } else if (next in MATRAS) {
        out += base + MATRAS[next];
        i++;
      } else {
        // Inherent "a", dropped at the end of a word (Hindi schwa deletion: "मिल" → "mil").
        const after = chars[i + 1];
        const wordEnds = after === undefined || !(isDevanagariLetter(after) || after in MATRAS || after === 'ं' || after === 'ँ' || after === 'ः');
        out += wordEnds ? base : `${base}a`;
      }
      continue;
    }
    if (ch in VOWELS) {
      out += VOWELS[ch];
      continue;
    }
    if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
      continue;
    }
    if (ch === 'ः') {
      out += 'h';
      continue;
    }
    if (ch === '।' || ch === '॥') {
      out += '.';
      continue;
    }
    if (ch === NUKTA_SIGN || ch === VIRAMA || ch in MATRAS) continue; // stray marks
    out += ch;
  }
  return out;
}

/** Folds spelling variants so "hazaar", "hajar" and "हज़ार" compare equal. */
export function norm(word) {
  return String(word)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ph/g, 'f')
    .replace(/z/g, 'j')
    .replace(/w/g, 'v')
    .replace(/q/g, 'k')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ou/g, 'au')
    .replace(/y$/g, 'i') // "hindy"/"hindi"
    .replace(/aya(?=[bcdfghjklmnpqrstvxz])/g, 'ai') // "nayak"/"naik", "gayakvad"/"gaikvad"
    .replace(/(.)\1+/g, '$1') // aa→a, ss→s, tt→t
    .replace(/([ie])n$/, '$1'); // nasal endings: "nahin"/"nahi", "hain"/"hai"
}

/** Lower-case Latin tokens of a transcript in any of the supported scripts. */
export function tokens(text) {
  return toLatin(text)
    .toLowerCase()
    .replace(/[₹]/g, ' rs ')
    .replace(/(\d),(?=\d)/g, '$1') // 1,500 → 1500
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** 0..1 similarity of two already-normalised words. */
export function similarity(a, b) {
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/** Whether two normalised words are the same word allowing for a typo-sized difference. */
export function sameWord(a, b) {
  if (a === b) return true;
  const len = Math.max(a.length, b.length);
  if (len <= 4) return false;
  return levenshtein(a, b) <= (len <= 7 ? 1 : 2);
}

/** "ramesh kumar" → "Ramesh Kumar". */
export function titleCase(text) {
  return String(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
