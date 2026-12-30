import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitText, translateOnline, translateText } from './translate.js';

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

test('a long text goes in parts the service takes, and nothing is lost', async () => {
  const text = 'Это первое предложение о погоде. '.repeat(25) + '\nКонец';
  const parts = splitText(text);
  assert.equal(parts.join(''), text);
  assert.ok(parts.length > 2 && parts.every((p) => new TextEncoder().encode(p).length <= 450));
  assert.equal(splitText('сло во '.repeat(200)).join(''), 'сло во '.repeat(200));
  const echo = async (url) => ({ ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: new URL(url).searchParams.get('q') } }) });
  assert.equal(await translateText('One. Two!\nThree', 'en', 'uz', echo), 'One. Two!\nThree');
});
