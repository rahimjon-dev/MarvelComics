// Online fallback for words that are not in the dictionary: MyMemory's free API.
// Called from the browser because its daily limit is counted per IP address, and
// a server's address would share one limit between all users.
const LANGS = ['en', 'ru', 'uz'];
const cache = new Map();

const decode = (s) =>
  s
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const fail = (code) => Object.assign(new Error(code), { code });

const same = (a, b) => a.toLowerCase().replace(/[^\p{L}\d]/gu, '') === b.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/**
 * The service answers with the closest phrase it knows, which may be another sentence.
 * That one is taken only if it is the same text; otherwise its machine translation is.
 */
function best(data, q) {
  const matches = Array.isArray(data?.matches) ? data.matches : [];
  const exact = matches.find((m) => m.translation && m['created-by'] !== 'MT!' && Number(m.match) >= 0.99 && same(String(m.segment || ''), q));
  const machine = matches.find((m) => m.translation && m['created-by'] === 'MT!');
  return String((exact || machine)?.translation || data?.responseData?.translatedText || '');
}

async function one(q, from, to, fetchImpl, max = 300) {
  let res, data;
  try {
    res = await fetchImpl(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q, langpair: `${from}|${to}` })}`, {
      signal: AbortSignal.timeout(12_000),
    });
    data = await res.json();
  } catch {
    throw fail('TRANSLATE_FAILED');
  }
  const warning = String(data?.responseData?.translatedText || '');
  let text = decode(best(data, q)).trim();
  if (to === 'uz') text = text.replace(/([og])['’ʻʼ`´]/gi, '$1‘');
  // The daily limit is reported as a warning in place of the translation.
  if (Number(data?.responseStatus) === 429 || /^MYMEMORY WARNING/i.test(warning)) throw fail('TRANSLATE_LIMIT');
  if (!res.ok || Number(data?.responseStatus) !== 200) throw fail('TRANSLATE_FAILED');
  return text.slice(0, max);
}

/** Returns { [lang]: text } for the two other languages, without the ones not found. */
export async function translateOnline(q, from, fetchImpl = fetch, to = LANGS) {
  const targets = to.filter((l) => l !== from);
  const key = `${from}:${targets}:${q.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);
  const done = await Promise.allSettled(targets.map((to) => one(q, from, to, fetchImpl)));
  if (done.every((d) => d.status === 'rejected')) throw done[0].reason;
  const tr = {};
  done.forEach((d, i) => {
    // An unknown word comes back unchanged: that is not a translation.
    if (d.value && d.value.toLowerCase() !== q.toLowerCase()) tr[targets[i]] = d.value;
  });
  if (done.every((d) => d.status === 'fulfilled')) cache.set(key, tr);
  return tr;
}

export const MAX_TEXT = 1000;
const MAX_PART = 450; // bytes; the service takes 500 at a time
const size = (s) => new TextEncoder().encode(s).length;

/** Cuts a text into parts the service takes, between sentences or, in a long one, between words. */
export function splitText(text) {
  const parts = [];
  for (const piece of text.match(/[^.!?\n]+[.!?]*\s*|[.!?\s]+/g) || []) {
    const small = size(piece) > MAX_PART ? piece.match(/\S+\s*|\s+/g) : [piece];
    for (const s of small) {
      if (parts.length && size(parts.at(-1) + s) <= MAX_PART) parts[parts.length - 1] += s;
      else parts.push(s);
    }
  }
  return parts;
}

/** A text of any length up to MAX_TEXT, from one language to another. */
export async function translateText(text, from, to, fetchImpl = fetch) {
  const key = `text:${from}:${to}:${text}`;
  if (cache.has(key)) return cache.get(key);
  const done = [];
  for (const part of splitText(text)) done.push(part.trim() ? (await one(part.trim(), from, to, fetchImpl, 2000)) + (/\n\s*$/.test(part) ? '\n' : ' ') : part);
  const result = done.join('').trim();
  cache.set(key, result);
  return result;
}
