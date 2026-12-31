// Translation of what the dictionary does not have: first by the AI on our server
// (server/ai.js), and when that is off or fails, by MyMemory's free API.
// MyMemory is called from the browser because its daily limit is counted per IP address, and
// a server's address would share one limit between all users.
import { knownTranslation, plausible } from './known.js';

const LANGS = ['en', 'ru', 'uz'];
const cache = new Map();

const decode = (s) =>
  s
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const fail = (code) => Object.assign(new Error(code), { code });

const same = (a, b) => a.toLowerCase().replace(/[^\p{L}\d]/gu, '') === b.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/**
 * The service mixes machine translations with phrases typed in by anyone, some of them
 * wrong ("Salom" was "Man yaxshi man"). So: the machine's one first; one from a person
 * only if it is for the same text and can be a translation at all.
 */
async function best(data, q, from, to) {
  if (!Array.isArray(data.matches) || !data.matches.length) return String(data.responseData?.translatedText || '');
  const matches = data.matches.filter((m) => m.translation);
  const machine = matches.find((m) => m['created-by'] === 'MT!');
  if (machine) return String(machine.translation);
  for (const m of matches) {
    const text = decode(String(m.translation)).trim();
    if (Number(m.match) >= 0.99 && same(String(m.segment || ''), q) && (await plausible(q, text, from, to).catch(() => false))) return text;
  }
  return '';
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
  // The daily limit is reported as a warning in place of the translation.
  if (Number(data?.responseStatus) === 429 || /^MYMEMORY WARNING/i.test(warning)) throw fail('TRANSLATE_LIMIT');
  if (!res.ok || Number(data?.responseStatus) !== 200) throw fail('TRANSLATE_FAILED');
  let text = decode(await best(data, q, from, to)).trim();
  if (to === 'uz') text = text.replace(/([og])['’ʻʼ`´]/gi, '$1‘');
  if (!text) throw fail('TRANSLATE_UNKNOWN');
  return text.slice(0, max);
}

let aiOffUntil = 0;

/** The AI's translation, or null when it is not available. */
async function byAi(text, from, to) {
  if (Date.now() < aiOffUntil) return null;
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, from, to }),
      signal: AbortSignal.timeout(12_000),
    });
    if (res.ok) return (await res.json()).text || null;
    // Not set up, or out of quota: no use asking again for each text.
    if ([429, 502, 503].includes(res.status)) aiOffUntil = Date.now() + (res.status === 502 ? 60_000 : 600_000);
  } catch { /* no connection to our server */ }
  return null;
}

const known = (text, from, to) => knownTranslation(text, from, to).catch(() => null); // without a connection

/** Returns { [lang]: text } for the two other languages, without the ones not found. */
export async function translateOnline(q, from, fetchImpl = fetch, to = LANGS) {
  const targets = to.filter((l) => l !== from);
  const key = `${from}:${targets}:${q.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);
  const done = await Promise.allSettled(targets.map(async (to) => (await known(q, from, to)) || (await byAi(q, from, to)) || one(q, from, to, fetchImpl)));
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

const sentences = (text) => text.match(/[^.!?\n]+[.!?]*\s*|[.!?\s]+/g) || [];
const space = (part) => (/\n\s*$/.test(part) ? '\n' : ' ');

/** Cuts a text into parts the service takes, between sentences or, in a long one, between words. */
export function splitText(text) {
  const parts = [];
  for (const piece of sentences(text)) {
    const small = size(piece) > MAX_PART ? piece.match(/\S+\s*|\s+/g) : [piece];
    for (const s of small) {
      if (parts.length && size(parts.at(-1) + s) <= MAX_PART) parts[parts.length - 1] += s;
      else parts.push(s);
    }
  }
  return parts;
}

/** A text of any length up to MAX_TEXT. Returns { text, by }: by is 'known', 'ai' or 'online'. */
export async function translateFrom(text, from, to, fetchImpl = fetch) {
  const key = `text:${from}:${to}:${text}`;
  if (cache.has(key)) return cache.get(key);
  const keep = (result) => {
    cache.set(key, result);
    return result;
  };
  const whole = await known(text.trim(), from, to);
  if (whole) return keep({ text: whole, by: 'known' });
  // Sentence by sentence; what is not known goes to the service.
  const pieces = [];
  for (const piece of sentences(text)) pieces.push([piece, piece.trim() && (await known(piece.trim(), from, to))]);
  let by = 'known';
  if (pieces.some(([piece, answer]) => piece.trim() && !answer)) {
    const ai = await byAi(text.trim(), from, to); // the whole text: it needs the context
    if (ai) return keep({ text: ai, by: 'ai' });
    by = 'online';
  }
  const done = [];
  let rest = '';
  const online = async () => {
    for (const part of splitText(rest)) done.push(part.trim() ? (await one(part.trim(), from, to, fetchImpl, 2000)) + space(part) : part);
    rest = '';
  };
  for (const [piece, answer] of pieces) {
    if (answer) {
      await online();
      done.push(answer + space(piece));
    } else rest += piece;
  }
  await online();
  return keep({ text: done.join('').trim(), by });
}

export const translateText = async (...args) => (await translateFrom(...args)).text;
