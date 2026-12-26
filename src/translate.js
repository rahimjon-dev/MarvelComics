// Online fallback for words that are not in the dictionary: MyMemory's free API.
// Called from the browser because its daily limit is counted per IP address, and
// a server's address would share one limit between all users.
const cache = new Map();

const decode = (s) =>
  s
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const fail = (code) => Object.assign(new Error(code), { code });

async function one(q, from, to, fetchImpl) {
  let res, data;
  try {
    res = await fetchImpl(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q, langpair: `${from}|${to}` })}`, {
      signal: AbortSignal.timeout(12_000),
    });
    data = await res.json();
  } catch {
    throw fail('TRANSLATE_FAILED');
  }
  const text = decode(String(data?.responseData?.translatedText || '')).trim();
  // The daily limit is reported as a warning in place of the translation.
  if (Number(data?.responseStatus) === 429 || /^MYMEMORY WARNING/i.test(text)) throw fail('TRANSLATE_LIMIT');
  if (!res.ok || Number(data?.responseStatus) !== 200) throw fail('TRANSLATE_FAILED');
  return text.slice(0, 300);
}

/** Returns { [lang]: text } for the two other languages, without the ones not found. */
export async function translateOnline(q, from, fetchImpl = fetch) {
  const key = `${from}:${q.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);
  const targets = ['en', 'ru', 'uz'].filter((l) => l !== from);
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
