import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translateOnline } from './translate.js';

const reply = (fn) => async (url) => Response.json(fn(new URL(url).searchParams.get('langpair')));
const ok = (translatedText) => ({ responseStatus: 200, responseData: { translatedText } });

test('decodes entities, drops echoes and remembers the answer', async () => {
  const get = reply((pair) => ok(pair === 'en|uz' ? 'do&#39;stim &amp; men' : 'My Friend'));
  assert.deepEqual(await translateOnline('my friend', 'en', get), { uz: "do'stim & men" });
  assert.deepEqual(await translateOnline('My friend', 'en', () => assert.fail('must be cached')), { uz: "do'stim & men" });
});

test('reports the daily limit and network failures; one language is enough', async () => {
  const limit = { responseStatus: 429, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL' } };
  await assert.rejects(translateOnline('a b', 'en', reply(() => limit)), { code: 'TRANSLATE_LIMIT' });
  await assert.rejects(translateOnline('a b', 'en', async () => { throw new TypeError('x'); }), { code: 'TRANSLATE_FAILED' });
  assert.deepEqual(await translateOnline('a b', 'en', reply((p) => (p === 'en|ru' ? ok('а б') : limit))), { ru: 'а б' });
});
