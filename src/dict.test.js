import assert from 'node:assert/strict';
import fs from 'node:fs';
import { before, test } from 'node:test';
import { exactEntry, examples, forLearning, guessLanguage } from './dict.js';

before(() => {
  globalThis.fetch = async (path) => {
    const file = `public${path.split('?')[0]}`;
    return { ok: fs.existsSync(file), status: fs.existsSync(file) ? 200 : 404, headers: new Headers({ 'content-type': 'application/json' }), json: async () => JSON.parse(fs.readFileSync(file)) };
  };
});

test('the language of a text', async () => {
  const uz = ['salom', 'Men bugun maktabga bordim', 'kitob', 'Bu juda yaxshi', 'o‘qish', 'ertaga kelaman', 'suv', 'Bugun havo issiq', 'Sen qayerda yashaysan?'];
  const en = ['hello', 'I went to school today', 'book', 'This is very good', 'water', 'My brother likes tea', "Don't worry", 'Where do you live?', 'beautiful flowers'];
  for (const s of uz) assert.equal(await guessLanguage(s, ['en', 'uz']), 'uz', s);
  for (const s of en) assert.equal(await guessLanguage(s, ['en', 'uz']), 'en', s);
  assert.equal(await guessLanguage('привет', ['ru', 'uz']), 'ru');
  assert.equal(await guessLanguage('hello', ['ru', 'uz']), 'uz');
});

test('a word becomes the one being learned, with sentences', async () => {
  const [mud] = await forLearning(await exactEntry('uz', 'balchiq'), 'en');
  assert.equal(mud.word, 'mud');
  const [first] = await examples(await exactEntry('uz', 'balchiq'), 'en');
  assert.equal(first.lang, 'en');
  assert.ok(first.bold.has('Mud') || first.bold.has('mud'));
  assert.equal((await exactEntry('uz', 'ot')).word, 'ot');
  assert.equal((await exactEntry('uz', "o'qituvchi")).word, 'o‘qituvchi');
});
