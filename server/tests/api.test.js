import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createTranslator } from '../ai.js';
import { createApp } from '../app.js';
import { connect } from '../db.js';

const db = connect(process.env.TEST_DATABASE_URL || '', { memory: true });
let ai = async () => 'x';
const app = createApp({ db, translator: (...args) => ai(...args) });
let server, base;

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

function client() {
  let cookie = '';
  const call = async (method, path, body, headers) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, set, ...(await res.json()) };
  };
  call.cookie = (value) => (value === undefined ? cookie : (cookie = value));
  return call;
}
const ali = { username: 'Ali_1', password: 'maxfiy12', learn: 'en', ui: 'uz' };

test('register signs in, stores the chosen languages and hides the password', async () => {
  const c = client();
  const r = await c('POST', '/register', ali);
  assert.equal(r.status, 201);
  assert.deepEqual(r.user, { username: 'Ali_1', learn: 'en', ui: 'uz' });
  assert.match(r.set, /HttpOnly; SameSite=Lax/);
  assert.equal((await c('GET', '/me')).user.username, 'Ali_1');
  const [row] = await db.query('SELECT password FROM users');
  assert.ok(!row.password.includes(ali.password));
  assert.equal((await client()('POST', '/register', { ...ali, username: 'ali_1' })).code, 'USERNAME_TAKEN');
  assert.equal((await client()('POST', '/register', { ...ali, username: 'b', password: '1' })).code, 'BAD_INPUT');
});

test('login: any letter case, optional new language, logout', async () => {
  const c = client();
  assert.equal((await c('POST', '/login', { username: 'ALI_1', password: ali.password })).user.learn, 'en');
  assert.equal((await c('POST', '/login', { username: 'ali_1', password: ali.password, learn: 'ru' })).user.learn, 'ru');
  assert.deepEqual((await c('PATCH', '/me', { ui: 'ru' })).user, { username: 'Ali_1', learn: 'ru', ui: 'ru' });
  await c('POST', '/logout');
  assert.equal((await c('GET', '/me')).user, null);
  assert.equal((await c('GET', '/words')).code, 'LOGIN_REQUIRED');
});

test('wrong passwords are limited; unknown users get the same answer', async () => {
  const c = client();
  assert.equal((await c('POST', '/login', { username: 'nobody', password: 'x' })).code, 'WRONG_LOGIN');
  for (let i = 0; i < 8; i++) assert.equal((await c('POST', '/login', { username: 'Ali_1', password: 'x' })).code, 'WRONG_LOGIN');
  assert.equal((await c('POST', '/login', { username: 'Ali_1', password: ali.password })).status, 429);
});

test('words: save, own words, duplicates, review schedule, other users', async () => {
  const c = client();
  await c('POST', '/register', { ...ali, username: 'vali' });
  const { word } = await c('POST', '/words', { lang: 'en', word: 'apple', tr: { uz: 'olma', ru: 'яблоко', en: 'apple' } });
  assert.deepEqual([word.tr, word.due, word.box], [{ uz: 'olma', ru: 'яблоко' }, true, 0]);
  assert.equal((await c('POST', '/words', { lang: 'en', word: 'Apple', tr: { uz: 'olma' } })).code, 'WORD_EXISTS');
  assert.equal((await c('POST', '/words', { lang: 'uz', word: 'choyxona', tr: { ru: 'чайхана' }, own: true })).word.own, true);
  assert.equal((await c('POST', '/words', { lang: 'en', word: 'x', tr: { en: 'x' } })).code, 'BAD_INPUT');
  let r = await c('POST', `/words/${word.id}/review`, { known: true });
  assert.deepEqual([r.word.box, r.word.due], [1, false]);
  for (let i = 0; i < 9; i++) r = await c('POST', `/words/${word.id}/review`, { known: true });
  assert.equal(r.word.box, 6);
  r = await c('POST', `/words/${word.id}/review`, { known: false });
  assert.deepEqual([r.word.box, r.word.due], [0, true]);

  const other = client();
  await other('POST', '/register', { ...ali, username: 'hasan' });
  assert.deepEqual((await other('GET', '/words')).words, []);
  assert.equal((await other('DELETE', `/words/${word.id}`)).status, 404);
  assert.equal((await other('POST', `/words/${word.id}/review`, { known: true })).status, 404);
  assert.equal((await c('DELETE', `/words/${word.id}`)).ok, true);
  assert.equal((await c('GET', '/words')).words.length, 1);
});

test('quiz keeps the best score per language and level', async () => {
  const c = client();
  await c('POST', '/register', { ...ali, username: 'quizchi' });
  await c('POST', '/quiz', { lang: 'en', level: 'a1', score: 7 });
  await c('POST', '/quiz', { lang: 'en', level: 'a1', score: 4 });
  const { results } = await c('POST', '/quiz', { lang: 'ru', level: 'b2', score: 10 });
  assert.deepEqual(results.sort((a, b) => a.best - b.best), [{ lang: 'en', level: 'a1', best: 7 }, { lang: 'ru', level: 'b2', best: 10 }]);
  assert.equal((await c('POST', '/quiz', { lang: 'en', level: 'a1', score: 11 })).code, 'BAD_INPUT');
  assert.equal((await client()('GET', '/quiz')).code, 'LOGIN_REQUIRED');
});

test('a session in use is renewed, and a group behind one address can sign up', async () => {
  const c = client();
  assert.equal((await c('POST', '/register', { ...ali, username: 'guruh_0' })).status, 201);
  assert.equal((await c('GET', '/me')).set, null);
  await db.query("UPDATE sessions SET expires_at = now() + interval '20 days'");
  assert.match((await c('GET', '/me')).set, /Max-Age=15552000/);
  assert.equal((await c('GET', '/me')).set, null);
  for (let i = 1; i <= 30; i++) assert.equal((await client()('POST', '/register', { ...ali, username: `guruh_${i}` })).status, 201);
});

test('deleting an account needs the password and removes everything', async () => {
  const c = client();
  const me = { username: 'Ketuvchi', password: ali.password };
  await c('POST', '/register', { ...ali, username: me.username });
  await c('POST', '/words', { lang: 'en', word: 'gone', tr: { uz: 'ketgan' } });
  await c('POST', '/quiz', { lang: 'en', level: 'a1', score: 5 });
  assert.equal((await c('POST', '/delete-account', { ...me, password: 'boshqa' })).code, 'WRONG_LOGIN');
  assert.equal((await c('GET', '/words')).words.length, 1);
  const count = async (table) => (await db.query(`SELECT count(*)::int AS n FROM ${table}`))[0].n;
  const before = { users: await count('users'), words: await count('words'), quiz: await count('quiz_results') };
  assert.match((await c('POST', '/delete-account', { ...me, username: 'ketuvchi' })).set, /Max-Age=0/);
  assert.deepEqual({ users: await count('users'), words: await count('words'), quiz: await count('quiz_results') }, { users: before.users - 1, words: before.words - 1, quiz: before.quiz - 1 });
  assert.equal((await c('GET', '/me')).user, null);
  assert.equal((await client()('POST', '/login', me)).code, 'WRONG_LOGIN');
});

test('deleting from the web page without signing in keeps other sessions', async () => {
  const other = client();
  await other('POST', '/register', { ...ali, username: 'qoluvchi' });
  await client()('POST', '/register', { ...ali, username: 'uzoqdan' });
  assert.equal((await other('POST', '/delete-account', { username: 'uzoqdan', password: ali.password })).ok, true);
  assert.equal((await other('GET', '/me')).user.username, 'qoluvchi');
});

test('every user has their own signed token; forged ones and ended sessions are refused', async () => {
  const ilhom = client(), bobur = client();
  await ilhom('POST', '/register', { ...ali, username: 'Ilhom' });
  await bobur('POST', '/register', { ...ali, username: 'Bobur' });
  const [name, token] = ilhom.cookie().split('=');
  const other = bobur.cookie().split('=')[1];
  assert.equal(token.split('.').length, 3);
  assert.notEqual(token, other);
  const read = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url'));
  const write = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const [head, , sign] = token.split('.');
  const forged = [
    [head, write({ ...read(token), sub: read(other).sub }), sign].join('.'), // someone else's id
    [write({ alg: 'none' }), write(read(other)), ''].join('.'),
    'x.y.z',
  ];
  for (const t of forged) {
    const c = client();
    c.cookie(`${name}=${t}`);
    assert.equal((await c('GET', '/words')).code, 'LOGIN_REQUIRED');
  }
  const copy = client();
  copy.cookie(`${name}=${token}`);
  assert.equal((await copy('GET', '/me')).user.username, 'Ilhom');
  await ilhom('POST', '/logout');
  assert.equal((await copy('GET', '/me')).user, null);
  assert.equal((await bobur('GET', '/me')).user.username, 'Bobur');
});

test('a page of another account cannot touch the signed-in one', async () => {
  const c = client();
  await c('POST', '/register', { ...ali, username: 'Yangi' });
  assert.equal((await c('GET', '/words', undefined, { 'X-Account': 'Eski' })).code, 'OTHER_ACCOUNT');
  assert.equal((await c('GET', '/words', undefined, { 'X-Account': 'Yangi' })).status, 200);
});

test('people signed in before JWTs stay signed in and get one', async () => {
  const c = client();
  await c('POST', '/register', { ...ali, username: 'avvalgi' });
  const [name, token] = c.cookie().split('=');
  const { sid } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  c.cookie(`${name}=${sid}`);
  const me = await c('GET', '/me');
  assert.equal(me.user.username, 'avvalgi');
  assert.match(me.set, /=eyJ[^;]+\./);
  assert.equal((await c('GET', '/me')).set, null);
});

test('mistakes: kept per user, once per word, until learned', async () => {
  const a = client(), b = client();
  await a('POST', '/register', { ...ali, username: 'xato_a' });
  await b('POST', '/register', { ...ali, username: 'xato_b' });
  const word = { lang: 'en', word: 'bridge', tr: { uz: 'ko‘prik', ru: 'мост' }, pos: 'n' };
  const { mistake } = await a('POST', '/mistakes', word);
  assert.equal((await a('POST', '/mistakes', word)).mistake.id, mistake.id);
  assert.deepEqual((await a('GET', '/mistakes')).mistakes, [{ ...word, id: mistake.id, accent: null }]);
  assert.deepEqual((await b('GET', '/mistakes')).mistakes, []);
  assert.equal((await b('DELETE', `/mistakes/${mistake.id}`)).status, 404);
  assert.equal((await a('DELETE', `/mistakes/${mistake.id}`)).ok, true);
  assert.deepEqual((await a('GET', '/mistakes')).mistakes, []);
  assert.equal((await a('POST', '/mistakes', { ...word, tr: {} })).code, 'BAD_INPUT');
});

test('AI translation: signed-in users only, checked input, a daily limit, no details on failure', async () => {
  const c = client();
  const body = { text: ' Bahor keldi ', from: 'uz', to: 'en' };
  assert.equal((await c('POST', '/translate', body)).status, 401);
  await c('POST', '/register', { ...ali, username: 'tarjimon' });
  ai = async (text, from, to, { auto }) => ({ text: `${text}|${auto}`, from, to });
  assert.deepEqual(await c('POST', '/translate', body), { status: 200, set: null, text: 'Bahor keldi|false', from: 'uz', to: 'en' });
  assert.equal((await c('POST', '/translate', { ...body, auto: true })).text, 'Bahor keldi|true');
  for (const bad of [{ to: 'uz' }, { text: ' ' }, { text: 'a'.repeat(1001) }, { from: 'de' }]) assert.equal((await c('POST', '/translate', { ...body, ...bad })).status, 400);
  ai = async () => { throw new Error('secret reason'); };
  assert.deepEqual(await c('POST', '/translate', body), { status: 502, set: null, code: 'AI_FAILED' });
  await db.query("INSERT INTO attempts (key) SELECT 'ai:' || id FROM users, generate_series(1, 200) WHERE username = 'tarjimon'");
  assert.equal((await c('POST', '/translate', body)).status, 429);
});

test('the AI request and what is accepted from it', async () => {
  assert.equal(createTranslator({ account: '', token: 'x' }), null);
  let sent;
  const answer = (content, extra = {}) => createTranslator({
    account: ' acc ', token: ' key\n',
    fetchImpl: async (url, options) => {
      sent = { url, headers: options.headers, ...JSON.parse(options.body) };
      return Response.json({ success: true, result: { choices: [{ message: { content }, finish_reason: 'stop', ...extra }] } });
    },
  });
  assert.equal((await answer('“Men o\'qiyapman”')('I am reading', 'en', 'uz')).text, 'Men o‘qiyapman');
  assert.match(sent.url, /accounts\/acc\/ai\/run\/@cf\//);
  assert.equal(sent.headers.Authorization, 'Bearer key');
  assert.deepEqual(sent.messages[1], { role: 'user', content: 'I am reading' });
  assert.equal(sent.chat_template_kwargs.enable_thinking, false);
  await assert.rejects(answer('I am reading')('Men o‘qiyapman', 'uz', 'ru'));
  await assert.rejects(answer('')('Men o‘qiyapman', 'uz', 'ru'));
  await assert.rejects(answer('Я', { finish_reason: 'length' })('Men', 'uz', 'ru'));
  // The language it found, when it was asked to look for it.
  assert.deepEqual(await answer('en>uz: Men o\'qiyapman')('I am reading', 'uz', 'en', { auto: true }), { text: 'Men o‘qiyapman', from: 'en', to: 'uz' });
  assert.deepEqual(await answer('Men o‘qiyapman')('I am reading', 'en', 'uz', { auto: true }), { text: 'Men o‘qiyapman', from: 'en', to: 'uz' });
  // The second model answers when the first fails.
  const asked = [];
  const second = createTranslator({
    account: 'a',
    token: 'b',
    fetchImpl: async (url) => {
      asked.push(url);
      if (asked.length === 1) throw new DOMException('late', 'TimeoutError');
      return Response.json({ success: true, result: { response: 'Hello' } });
    },
  });
  assert.equal((await second('Salom', 'uz', 'en')).text, 'Hello');
  assert.notEqual(asked[0], asked[1]);
  // It also helps when the first is only slow, and is not asked when that one is quick.
  const race = (ms) => createTranslator({
    account: 'a',
    token: 'b',
    fetchImpl: async (url, { signal }) => {
      asked.push(url);
      if (url === asked[0]) await new Promise((resolve, reject) => { setTimeout(resolve, ms); signal.addEventListener('abort', () => reject(signal.reason)); });
      return Response.json({ success: true, result: { response: url === asked[0] ? 'First' : 'Second' } });
    },
  });
  assert.equal((await race(8000)('Salom', 'uz', 'en')).text, 'Second');
  assert.equal(asked.length, 4);
  assert.equal((await race(10)('Salom', 'uz', 'en')).text, 'First');
  assert.equal(asked.length, 5);
  const refused = createTranslator({ account: 'a', token: 'b', fetchImpl: async () => Response.json({ success: false, errors: [{ code: 10000, message: 'Authentication error' }] }, { status: 401 }) });
  await assert.rejects(refused('Men', 'uz', 'ru'), /401: 10000 Authentication error/);
});

test('the AI health check uses fixed texts, hides details and is limited', async () => {
  const c = client();
  ai = async (text, from, to) => ({ text: `${text}!`, from, to });
  const good = await c('GET', '/health/ai');
  assert.equal(good.ok, true);
  assert.equal(good.samples.length, 5);
  assert.equal((await c('GET', '/health/ai?set=99')).status, 400);
  ai = async () => { throw Object.assign(new Error('/accounts/abc is wrong'), { codes: [401, 10000] }); };
  const bad = await c('GET', '/health/ai');
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.samples[0].error, [401, 10000]);
  assert.doesNotMatch(JSON.stringify(bad), /abc/);
  await db.query("INSERT INTO attempts (key) SELECT 'ai-check' FROM generate_series(1, 40)");
  assert.equal((await c('GET', '/health/ai')).status, 429);
});
