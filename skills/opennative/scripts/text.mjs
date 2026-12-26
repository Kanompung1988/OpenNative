// Text functions shared by the command line, the command hook and the interpreter.
// No imports: the interpreter runs where Node's modules don't exist.

// Measured on Claude (benchmarks/results/token-tax.json): tokens per character in that language's
// script, and how many times more tokens a text takes than the same text in English.
export const RATES = {
  th: ['Thai', 0.96, 2.73], ja: ['Japanese', 1.065, 1.21], zh: ['Chinese', 1.348, 1.23], ko: ['Korean', 1.37, 1.62],
  vi: ['Vietnamese', 0.558, 1.89], hi: ['Hindi', 0.816, 2.29], ar: ['Arabic', 0.747, 1.9], ru: ['Russian', 0.443, 1.41],
  my: ['Burmese', 1.295, 5.09], km: ['Khmer', 1.13, 3.27], lo: ['Lao', 1.462, 3.7],
};
const LATIN_TOKENS_PER_CHAR = 0.336;

const SCRIPTS = {
  th: /\p{Script=Thai}/gu, ko: /\p{Script=Hangul}/gu, hi: /\p{Script=Devanagari}/gu,
  ar: /\p{Script=Arabic}/gu, ru: /\p{Script=Cyrillic}/gu, my: /\p{Script=Myanmar}/gu,
  km: /\p{Script=Khmer}/gu, lo: /\p{Script=Lao}/gu,
};
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const HAN = /\p{Script=Han}/gu;
const VIETNAMESE = /[ăđơưĂĐƠƯ\u1EA0-\u1EF9]/g;
const CODE = /```[\s\S]*?```|`[^`\n]+`|https?:\/\/\S+/g;
export const count = (text, re) => (text.match(re) || []).length;

/** Characters per language. Vietnamese is Latin script, so there the whole text counts. */
export function languages(text) {
  const out = {};
  for (const [lang, re] of Object.entries(SCRIPTS)) {
    const n = count(text, re);
    if (n) out[lang] = n;
  }
  const kana = count(text, KANA), han = count(text, HAN);
  if (kana + han) out[kana * 10 > han ? 'ja' : 'zh'] = kana + han;
  const vi = count(text, VIETNAMESE), latin = count(text, /\p{Script=Latin}/gu);
  if (vi >= 2 && vi * 25 > latin) out.vi = text.length;
  return out;
}

/** The language a prompt is written in, or null for English and other untracked languages. */
export function detect(text) {
  const prose = text.replace(CODE, ' ');
  const [top] = Object.entries(languages(prose)).sort((a, b) => b[1] - a[1]);
  if (!top || top[1] < 4) return null;
  return top[1] * 10 >= count(prose, /\p{L}/gu) ? top[0] : null;
}

/** How much of the prose is written in a language, from 0 to 1. Quoted words in another one keep it below 1. */
export function share(text, lang) {
  const prose = text.replace(CODE, ' ');
  return Math.min(1, (languages(prose)[lang] || 0) / (count(prose, /[\p{L}\p{M}]/gu) || 1));
}

/** Estimated Claude tokens now, and for the same content in English. */
export function estimate(text) {
  const langs = languages(text);
  let native = 0, english = 0, chars = 0;
  for (const [lang, n] of Object.entries(langs)) {
    const tokens = n * RATES[lang][1];
    native += tokens; english += tokens / RATES[lang][2]; chars += n;
  }
  const rest = Math.max(0, text.length - chars) * LATIN_TOKENS_PER_CHAR;
  return { now: native + rest, english: english + rest, native, saved: native - english };
}

// ---------- text that must survive translation ----------

const LITERALS = [
  [/^```[\s\S]*?^```/gm, 'code block'],
  [/`[^`\n]+`/g, 'code'],
  [/https?:\/\/[^\s<>"')\]\u0E00-\u0E7F\u3000-\u9FFF\uAC00-\uD7AF]+/g, 'url'],
  [/(?:[\w@.~-]*\/)+[\w@.*-]+/g, 'path'],
  [/[\w-]+(?:\.[\w-]+)+/g, 'name'],
  [/\b(?:[a-z]+[A-Z]\w*|[A-Z][a-z]+[A-Z]\w*|\w+_\w+|[a-z]+(?:-[a-z0-9]+)+)\b/g, 'name'],
  [/\d+(?:[.,:]\d+)*/g, 'number'],
];
export const tidy = (s) => s.replace(/\r\n/g, '\n').normalize('NFC');
export const digits = (s) => s.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));

/** Everything in a file that must survive translation unchanged. */
export function literals(text) {
  let rest = digits(tidy(text));
  const found = new Map();
  for (const [re, kind] of LITERALS) {
    rest = rest.replace(re, (m) => {
      const value = kind === 'code block' ? m : m.replace(/[.,:]+$/, '');
      if (value) found.set(value, kind);
      return ' ';
    });
  }
  return found;
}

const headings = (text) => count(tidy(text).replace(/^```[\s\S]*?^```/gm, ''), /^#{1,6} /gm);
const bullets = (text) => count(tidy(text).replace(/^```[\s\S]*?^```/gm, ''), /^\s*(?:[-*+]|\d+[.)]) /gm);

/** What a build lost from its source. */
export function check(source, build) {
  const target = digits(tidy(build));
  const numbers = new Set(target.match(/\d+(?:[.,:]\d+)*/g) || []);
  const missing = [...literals(source)].filter(([v, kind]) => (kind === 'number' ? !numbers.has(v) : !target.includes(v)));
  const warnings = [];
  if (headings(source) > headings(build)) warnings.push(`headings: ${headings(source)} in the source, ${headings(build)} in the build`);
  if (bullets(source) > bullets(build)) warnings.push(`list items: ${bullets(source)} in the source, ${bullets(build)} in the build`);
  return { missing, warnings };
}

const KEEP = [
  /`[^`\n]+`/g,
  /https?:\/\/[^\s<>"')\]]+/g,
  /(?:[\w@~.-]+[\\/])+[\w@-]+\.[a-z]\w{0,9}/gi,
  /\b[\w-]{2,}\.(?:[a-z][a-z0-9]{0,4})\b/g,
  /\b(?:[a-z]+[A-Z]\w*|\w+_\w+)\b/g,
  /\d+(?:[.,:]\d+)*/g,
];

/** The parts of an English reply that a translation has to repeat exactly: code, links, files, names, numbers. */
export function keep(english) {
  let rest = digits(tidy(english));
  const found = new Set();
  for (const re of KEEP) rest = rest.replace(re, (m) => { found.add(m.replace(/[.,:]+$/, '')); return ' '; });
  return [...found];
}

const BASES = { สิบหก: 16, สิบ: 10, แปด: 8, สอง: 2 };

/** Which of those parts a translation lost. Thai writes "base 10" in words. */
export function lost(english, translation) {
  const target = digits(tidy(translation)).replace(/(?<=ฐาน)(?:สิบหก|สิบ|แปด|สอง)/g, (word) => ` ${BASES[word]}`);
  const numbers = new Set(target.match(/\d+(?:[.,:]\d+)*/g) || []);
  return keep(english).filter((v) => (/^[\d.,:]+$/.test(v) ? !numbers.has(v) : !target.includes(v)));
}

/** Words in another script inside an English reply are data or product text, so a translation repeats them too. */
export function foreign(english, translation) {
  const words = tidy(english).match(/(?:(?!\p{Script=Latin})[\p{L}\p{M}])+/gu) ?? [];
  return [...new Set(words)].filter((w) => !tidy(translation).includes(w));
}

/** Latin words in a translation that the English gives no reason for. Vietnamese is written in Latin letters itself. */
export function invented(english, translation, lang) {
  if (lang === 'vi') return [];
  const source = english.toLowerCase();
  const words = translation.replace(CODE, ' ').match(/[A-Za-z]{3,}/g) ?? [];
  return [...new Set(words)].filter((w) => !source.includes(w.toLowerCase().slice(0, Math.max(3, Math.ceil(w.length * 0.6)))));
}

/** Words in a third language, which a small model slips in now and then, as in "กลางchừng". */
export function stray(english, translation, lang) {
  const own = lang === 'ja' || lang === 'zh' ? /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu : lang === 'vi' ? /\p{Script=Latin}/gu : SCRIPTS[lang];
  const others = translation.normalize('NFC').replace(CODE, ' ').replace(own, ' ').match(/\p{L}+/gu) ?? [];
  return [...new Set(others)].filter((word) => /[^A-Za-z]/.test(word) && !english.normalize('NFC').includes(word));
}

/** What a person said in their own words: a prompt without code, quoted text and pasted blocks, cut to a few lines. */
export const spoken = (text) => protect(text).bare.replace(/\[\[\d+\]\]/g, ' ').replace(CODE, ' ').replace(QUOTES, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);

/** How many questions a text asks, outside code. Thai has no full stop, so there the mark is what shows one. */
export const questions = (text) => count(text.replace(CODE, ' '), /[?？؟]+/g);

// A small model often leaves the mark out in Thai, where the words already ask.
const ASKING = { th: /ไหม|มั้ย|หรือไม่|หรือเปล่า|หรือยัง|ทำไม|อะไร|อย่างไร|ยังไง|เท่าไร|เท่าไหร่|เมื่อไร|เมื่อไหร่|ที่ไหน|ใคร|กี่/g };
const REPORTED = { th: /ว่า[^\n?]{0,60}$/ }; // "ask whether to fix it" asks nobody anything
const ASKED = { th: /((?:ไหม|มั้ย|หรือไม่|หรือเปล่า|หรือยัง)(?:ครับ|คะ)?)(?=[*_]*(?:\s|$))/g };
export const asks = (text, lang) => (ASKING[lang] ? count(text.replace(CODE, ' '), ASKING[lang]) : 0);

/** Puts question marks back after the words that end a question, when that gives as many as the English has. */
export function mark(english, translation, lang) {
  if (!ASKED[lang] || questions(translation) >= questions(english)) return translation;
  const marked = translation.replace(ASKED[lang], (words, _, at) => (REPORTED[lang].test(translation.slice(0, at)) ? words : `${words}?`));
  return questions(marked) === questions(english) ? marked : translation;
}

/** A phrase of six words or more that a translation left in English, outside code and quotes, or ''. */
export function leftover(english, translation) {
  const prose = (text) => text.replace(CODE, ' ').replace(/"[^"\n]*"|“[^”\n]*”/g, ' ');
  const phrases = prose(translation).match(/[A-Za-z][\w'’-]*(?:[ ,]+[A-Za-z][\w'’-]*){5,}/g) ?? [];
  return phrases.find((phrase) => prose(english).includes(phrase)) ?? '';
}

// ---------- prompts on their way to Claude ----------

const ASIDE = /```[\s\S]*?(?:```|$)|<([a-z][\w-]*)[^>]*>[\s\S]*?<\/\1>/g;

/** Takes code blocks and tagged blocks out of a prompt, so no translator can touch them. */
export function protect(text) {
  const parts = [];
  const bare = text.replace(ASIDE, (m) => `[[${parts.push(m)}]]`);
  return { bare, restore: (t) => t.replace(/\[\[(\d+)\]\]/g, (m, n) => parts[n - 1] ?? m) };
}

/** How many lines of a text hold something. */
export const filled = (text) => text.split('\n').filter((l) => l.trim()).length;

const QUOTES = /"([^"\n]+)"|“([^”\n]+)”|'([^'\n]+)'|‘([^’\n]+)’|「([^」\n]+)」|『([^』\n]+)』/g;

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Why the English for a prompt can't be sent, or '' when it can. `typed` is what the person wrote. */
export function loose(typed, english, lang) {
  const quoted = [...typed.matchAll(QUOTES)].map((m) => m.slice(1).find(Boolean)).filter((q) => languages(q)[lang]);
  const isSpelled = (v) => NUMBERS[v] && new RegExp(`\\b${NUMBERS[v]}\\b`, 'i').test(english);
  const missing = [...lost(typed, english).filter((v) => !isSpelled(v)), ...quoted.filter((q) => !english.includes(q))];
  if (missing.length) return `these have to be copied exactly: ${missing.join('  ')}`;
  if (filled(english) !== filled(typed)) return 'it did not keep the same lines';
  if (english.length > typed.length * 2.5 + 60) return 'it held something besides the translation';
  const prose = quoted.reduce((rest, q) => rest.replaceAll(q, ' '), english);
  return share(prose, lang) > 0.1 ? 'it was not in English' : '';
}

const LONG = 600;

/**
 * Cuts a reply into pieces while it streams, so each can be translated as soon as it is complete.
 * A piece ends at a blank line, never inside a code block; a long list may also be cut between items.
 */
export function splitter() {
  let rest = '', piece = '', fence = '';
  const take = (out) => { if (piece) out.push(piece); piece = ''; };
  function line(text, out) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(text)?.[1];
    if (fence) {
      piece += text;
      if (mark && mark.startsWith(fence)) { fence = ''; take(out); }
      return;
    }
    if (mark) { take(out); fence = mark; piece = text; return; }
    if (piece.length > LONG && /^\s{0,3}(?:[-*+]|\d+[.)]) /.test(text)) take(out);
    piece += text;
    if (!text.trim() && piece.trim()) take(out);
  }
  return {
    push(text) {
      const out = [], lines = (rest + text).split('\n');
      rest = lines.pop();
      for (const l of lines) line(l + '\n', out);
      return out;
    },
    flush() {
      const out = [];
      if (rest) line(rest, out);
      rest = ''; take(out); fence = '';
      return out;
    },
  };
}
