// The dictionary is a set of static files, one per language and first letter
// (built by scripts/build-dict.py), so searching costs the server nothing.
// Entry: [word, part of speech, first translation, second translation, accented form?]
const OTHERS = { ru: ['en', 'uz'], en: ['ru', 'uz'], uz: ['en', 'ru'] };
const LANGUAGES = Object.keys(OTHERS);
const cache = new Map();

export const norm = (s) => s.trim().toLowerCase().replace(/ё/g, 'е').replace(/[‘’ʻʼ'`´-]/g, '').replace(/\s+/g, ' ');

function load(path) {
  if (!cache.has(path)) {
    const p = fetch(`/dict/${path}.json`).then((r) => {
      if (r.ok && r.headers.get('content-type')?.includes('json')) return r.json();
      if (r.status === 404 || r.ok) return []; // no words start with this letter
      throw new Error('NETWORK');
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
}

export function toEntry(lang, [word, pos, a, b, accent]) {
  const [l1, l2] = OTHERS[lang];
  return { lang, word, pos, accent, tr: { ...(a && { [l1]: a }), ...(b && { [l2]: b }) } };
}

export function searchLanguages(q, learn) {
  if (/[а-яё]/i.test(q)) return ['ru'];
  return learn === 'uz' ? ['uz', 'en'] : ['en', 'uz'];
}

/** As above, without a language the letters rule out. */
export function guessLanguages(q, learn) {
  if (/[og][‘’ʻʼ`´]|[og]'(?!s\b|clock)|q(?!u)/i.test(q)) return ['uz'];
  return searchLanguages(q, learn);
}

// True if a and b differ by one letter added, removed, replaced or swapped.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (s, n) => s.slice(i + n);
  return (
    rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, 2) === rest(b, 2))
  );
}

// Every word of a list in its searchable form, worked out once per list.
const normed = new WeakMap();
function normedWords(list) {
  if (!normed.has(list)) normed.set(list, list.map((row) => norm(row[0])));
  return normed.get(list);
}

/** Exact match first, then words that start with the query, most frequent first. */
export async function search(query, learn, limit = 60) {
  const q = norm(query);
  if (!q) return { results: [], similar: [], exact: 0 };
  const langs = searchLanguages(q, learn);
  const lists = await Promise.all(langs.map((l) => load(`${l}/${q.charCodeAt(0).toString(16)}`)));
  const exact = [], prefix = [], similar = [];
  lists.forEach((list, i) => {
    let n = 0;
    normedWords(list).forEach((w, k) => {
      if (w === q) exact.push(toEntry(langs[i], list[k]));
      else if (n < limit && w.startsWith(q)) {
        n++;
        prefix.push({ n, e: toEntry(langs[i], list[k]) });
      }
    });
  });
  // Shown only when nothing else is found.
  if (q.length > 3 && !exact.length && !prefix.length) {
    lists.forEach((list, i) => {
      const words = normedWords(list);
      for (let k = 0; k < list.length && similar.length < 6; k++) if (near(words[k], q)) similar.push(toEntry(langs[i], list[k]));
    });
  }
  // "ot" also finds "o‘t": the word as it was written comes first.
  const asTyped = query.trim().toLowerCase();
  exact.sort((a, b) => (b.word.toLowerCase() === asTyped) - (a.word.toLowerCase() === asTyped));
  prefix.sort((a, b) => a.n - b.n); // interleave the two languages
  return { results: [...exact, ...prefix.map((p) => p.e)].slice(0, limit), similar, exact: exact.length };
}

/**
 * A word found in another language, turned into the words of the language being
 * learned: "olma" gives "apple" to someone learning English.
 */
export async function forLearning(entry, learn) {
  if (entry.lang === learn || !entry.tr[learn]) return [entry];
  const meanings = entry.tr[learn].split('; ').filter((m) => m.length <= 80).slice(0, 3);
  if (!meanings.length) return [entry];
  return Promise.all(
    meanings.map(async (word) => {
      const list = await load(`${learn}/${norm(word).charCodeAt(0).toString(16)}`).catch(() => []);
      const at = normedWords(list).indexOf(norm(word));
      const known = at >= 0 && toEntry(learn, list[at]);
      if (known && known.tr[entry.lang]?.split('; ').some((w) => norm(w) === norm(entry.word))) return known;
      const tr = { [entry.lang]: entry.word };
      // With one meaning the third language says the same thing.
      const [third] = LANGUAGES.filter((l) => l !== learn && l !== entry.lang);
      if (meanings.length === 1 && entry.tr[third]) tr[third] = entry.tr[third];
      return { lang: learn, word, pos: entry.pos, tr };
    }),
  );
}

export const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
export const levelWords = (lang, level) => load(`levels/${lang}-${level}`).then((list) => list.map((row) => toEntry(lang, row)));

/** The same word for everybody during one day. */
export async function wordOfDay(lang) {
  const list = await levelWords(lang, 'a2');
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return list[(day * 7919) % list.length];
}
export const stats = () => load('stats');
export const wordKey = (lang, word) => `${lang}:${word.toLowerCase()}`;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
