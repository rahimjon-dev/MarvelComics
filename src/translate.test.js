import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { detect } from './known.js';
import { splitText, translateFrom, translateOnline, translateText } from './translate.js';

const reply = (fn) => async (url) => Response.json(fn(new URL(url).searchParams.get('langpair')));
const ok = (translatedText) => ({ responseStatus: 200, responseData: { translatedText } });

test('decodes entities, drops echoes and remembers the answer', async () => {
  const get = reply((pair) => ok(pair === 'en|uz' ? 'do&#39;stim &amp; men' : 'My Friend'));
  assert.deepEqual(await translateOnline('my friend', 'en', get), { uz: "do‘stim & men" });
  assert.deepEqual(await translateOnline('My friend', 'en', () => assert.fail('must be cached')), { uz: "do‘stim & men" });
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

test('a similar phrase of someone else is not taken for a translation', async () => {
  const answer = (matches) => async () => ({ ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: matches[0].translation }, matches }) });
  const other = { segment: 'I would like to ask', translation: 'Men sizdan so\'ramoqchiman', match: 0.9, 'created-by': 'x' };
  const machine = { segment: 'I would like to learn.', translation: 'Men o\'rganmoqchiman.', match: 0.85, 'created-by': 'MT!' };
  assert.equal(await translateText('I would like to learn.', 'en', 'uz', answer([other, machine])), 'Men o‘rganmoqchiman.');
  const exact = { ...other, segment: 'I would like to learn', translation: 'O\'rganmoqchiman', match: 1 };
  assert.equal(await translateText('I would like to learn!', 'en', 'uz', answer([other, machine, exact])), 'Men o‘rganmoqchiman.');
});

test('everyday phrases and words need no online service', async () => {
  const online = globalThis.fetch;
  globalThis.fetch = async (path) => {
    const file = `public${path.split('?')[0]}`;
    return { ok: fs.existsSync(file), status: fs.existsSync(file) ? 200 : 404, headers: new Headers({ 'content-type': 'application/json' }), json: async () => JSON.parse(fs.readFileSync(file)) };
  };
  const no = () => assert.fail('must not go online');
  const cases = [
    ['Salom', 'uz', 'en', 'Hello'], ['salom', 'uz', 'ru', 'Привет'], ['Raxmat!', 'uz', 'en', 'Thank you!'],
    ['Salom, qalaysan?', 'uz', 'en', 'Hello, how are you?'], ['salom, qalesan', 'uz', 'en', 'Hello, how are you?'], ['men seni yaxshi koraman', 'uz', 'en', 'I love you'],
    ['Good morning', 'en', 'uz', 'Xayrli tong'], ["What's your name?", 'en', 'uz', 'Isming nima?'], ['kitob', 'uz', 'en', 'book'],
    ['Как дела?', 'ru', 'uz', 'Qalaysan?'], ['men', 'uz', 'en', 'I'], ['Salom. Isming nima?', 'uz', 'ru', 'Привет. Как тебя зовут?'],
  ];
  for (const [q, from, to, want] of cases) assert.equal(await translateText(q, from, to, no), want);
  // Only the unknown sentence goes online; a wrong answer typed by someone is refused.
  const seen = [];
  const service = (matches) => async (url) => {
    seen.push(new URL(url).searchParams.get('q'));
    return { ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: 'x' }, matches }) };
  };
  assert.equal(await translateText('Salom! Kecha ko‘chada Karimni uchratdim.', 'uz', 'en', service([{ segment: 'x', translation: 'I met Karim in the street yesterday.', match: 0.85, 'created-by': 'MT!' }])), 'Hello! I met Karim in the street yesterday.');
  assert.deepEqual(seen, ['Kecha ko‘chada Karimni uchratdim.']);
  const bad = [{ segment: 'Salomlar bo‘lsin', translation: 'Man yaxshi man', match: 1, 'created-by': 'someone' }];
  await assert.rejects(translateText('Salomlar bo‘lsin', 'uz', 'en', service(bad)), { code: 'TRANSLATE_UNKNOWN' });
  globalThis.fetch = online;
});

test('the AI comes before the online service, which takes over when the AI fails', async () => {
  const before = globalThis.fetch;
  const asked = [];
  let status = 200;
  globalThis.fetch = async (path, options) => {
    if (path !== '/api/translate') return { ok: false, status: 404, headers: new Headers() };
    asked.push(JSON.parse(options.body).text);
    return Response.json({ text: 'Spring came. All is well.' }, { status });
  };
  const other = async () => Response.json(ok('Another one'));
  assert.deepEqual(await translateFrom('Bahor keldi. Hammasi durust.', 'uz', 'en', () => assert.fail('not needed')), { text: 'Spring came. All is well.', by: 'ai', from: 'uz', to: 'en' });
  assert.deepEqual(asked, ['Bahor keldi. Hammasi durust.']);
  status = 502; // one failure: the next text is tried again
  assert.equal((await translateFrom('Yoz keldi', 'uz', 'en', other)).by, 'online');
  assert.equal(asked.length, 2);
  status = 503;
  assert.deepEqual(await translateFrom('Kuz keldi', 'uz', 'en', other), { text: 'Another one', by: 'online', from: 'uz', to: 'en' });
  await translateFrom('Qish keldi', 'uz', 'en', other);
  assert.equal(asked.length, 3); // it is off: not asked again at once
  globalThis.fetch = before;
});

test('finds out which of the three languages a text is in', async () => {
  const before = globalThis.fetch;
  globalThis.fetch = async (path) => {
    const file = `public${path.split('?')[0]}`;
    return { ok: fs.existsSync(file), status: fs.existsSync(file) ? 200 : 404, headers: new Headers({ 'content-type': 'application/json' }), json: async () => JSON.parse(fs.readFileSync(file)) };
  };
  const cases = [['Я иду домой', 'ru'], ['Мен сени яхши кўраман', 'uz'], ['ismim Rahim', 'uz'], ['man uyga ketvoman', 'uz'], ['I went home', 'en'], ['telefonim ishlamayapti', 'uz'], ['give me the book', 'en']];
  for (const [text, want] of cases) for (const learn of ['en', 'ru']) assert.equal(await detect(text, learn), want, text);
  globalThis.fetch = before;
});
