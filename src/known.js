// Translations checked by hand, tried before the online service: everyday phrases
// (scripts/phrases.txt, scripts/sentences.txt) and single words of the dictionary.
import { exactEntry, guessLanguage, load } from './dict.js';

const ORDER = ['en', 'ru', 'uz'];
const EDGE = /^[^\p{L}\d]+|[^\p{L}\d]+$/gu;

/** The same phrase typed in another way: "Raxmat!" and "rahmat", "yaxshi ko'raman" and "yaxshi koraman". */
export function phraseKey(text, lang) {
  const s = text.toLowerCase().replace(/ё/g, 'е').replace(/[‘’ʻʼ'`´]/g, '').replace(/[^\p{L}\d]+/gu, ' ').trim();
  return lang === 'uz' ? s.replace(/x/g, 'h') : s;
}

let table;
function phrases() {
  table ||= load('phrases')
    .then((rows) => {
      const maps = ORDER.map(() => new Map());
      for (const row of rows) {
        row.forEach((ways, i) => {
          for (const way of ways) {
            const key = phraseKey(way, ORDER[i]);
            if (!maps[i].has(key)) maps[i].set(key, row);
          }
        });
      }
      return maps;
    });
  table.catch(() => (table = null));
  return table;
}

const QUESTION = /^(who|what|where|when|why|how|do|does|did|are|is|can|could|may|would)\b.* /i;
const CAPITAL = /^(i|(mon|tues|wednes|thurs|fri|satur|sun)day|january|february|april|june|july|august|(septem|octo|novem|decem)ber|english|russian|uzbek)$/;
const endOf = (s) => s.match(/[^\p{L}\d]*$/u)[0].trim();

async function look(text, from, to, words) {
  const row = (await phrases())[ORDER.indexOf(from)].get(phraseKey(text, from));
  if (row) return row[ORDER.indexOf(to)][0] + (QUESTION.test(row[0][0]) && !endOf(row[0][0]) ? '?' : '');
  if (!words || text.split(/\s+/).length > 3) return null;
  const word = (await exactEntry(from, text))?.tr[to]?.split('; ')[0];
  return to === 'en' && CAPITAL.test(word) ? word[0].toUpperCase() + word.slice(1) : word;
}

/** The translation of a whole phrase or sentence, or null when it is not known. Without `words`, only of what was translated by hand. */
export async function knownTranslation(text, from, to, words = true) {
  const bare = text.replace(EDGE, '');
  if (!bare) return null;
  let found = await look(bare, from, to, words);
  if (!found && bare.includes(',')) {
    // "Salom, qalaysan?": each part on its own.
    const parts = await Promise.all(bare.split(/\s*,\s*/).map((p) => look(p, from, to, words)));
    if (parts.every(Boolean)) found = parts.map((p, i) => (i ? small(p) : p.replace(EDGE, ''))).join(', ');
  }
  if (!found) return null;
  const own = found.replace(EDGE, '');
  const big = bare[0] !== bare[0].toLowerCase();
  return (big ? own[0].toUpperCase() + own.slice(1) : own) + (endOf(text) || endOf(found));
}

const small = (s) => (/^I\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1));

/** Which of the three languages a text is in; the one being learned wins a tie. */
export function detect(text, learn) {
  if (/[ўқғҳ]/i.test(text)) return 'uz';
  if (/[а-яё]/i.test(text)) return 'ru';
  return languageOf(text, learn === 'ru' ? ['uz', 'en'] : ['en', 'uz']);
}

/** Which of the two languages a text is in: a known phrase tells it for sure. */
export async function languageOf(text, pair) {
  const first = text.split(/[,.!?\n]/).find((p) => /\p{L}/u.test(p)) || text;
  const maps = await phrases().catch(() => null);
  for (const part of maps ? [text, first] : []) {
    const known = pair.filter((l) => maps[ORDER.indexOf(l)].has(phraseKey(part, l)));
    if (known.length === 1) return known[0];
  }
  return guessLanguage(text, pair);
}

/**
 * Whether an answer someone typed into the online service can be a translation at all:
 * right letters, a sensible length and no words of the language it was made from.
 */
export async function plausible(source, answer, from, to) {
  const cyrillic = /[а-яё]/i.test(answer);
  if (!/\p{L}/u.test(answer) || cyrillic !== (to === 'ru')) return false;
  const ratio = answer.length / source.length;
  if (source.length > 8 ? ratio < 0.3 || ratio > 3.5 : answer.length > 30) return false;
  if (to === 'ru' || from === 'ru') return true;
  for (const w of answer.split(/[^\p{L}‘’ʻʼ'`´-]+/u).filter(Boolean)) {
    const [there, here] = await Promise.all([exactEntry(from, w), exactEntry(to, w)]);
    if (there && !here && !source.toLowerCase().includes(w.toLowerCase())) return false;
  }
  return true;
}
