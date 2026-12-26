import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { toEntry } from './dict.js';
import { answerLang, letterQuestion, makeQuiz, QUIZ_SIZE } from './quiz.js';

const read = (lang, level) => JSON.parse(fs.readFileSync(new URL(`../public/dict/levels/${lang}-${level}.json`, import.meta.url))).map((r) => toEntry(lang, r));

test('every language and level gives full, fair quizzes in every mode', () => {
  for (const lang of ['en', 'ru', 'uz']) {
    for (const level of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
      const list = read(lang, level);
      assert.ok(list.length >= 200, `${lang} ${level}: ${list.length}`);
      for (const ui of ['en', 'ru', 'uz']) {
        for (const mode of ['choice', 'letter', 'mix']) {
          const quiz = makeQuiz(list, { ui, mode });
          assert.equal(quiz.length, QUIZ_SIZE);
          assert.equal(new Set(quiz.map((q) => q.entry.word)).size, QUIZ_SIZE);
          for (const q of quiz) {
            assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4);
            assert.ok(q.options.includes(q.answer));
            if (q.kind === 'letter') assert.equal((q.before + q.answer + q.after).toLowerCase(), q.entry.word.toLowerCase());
            else assert.ok(q.answer.toLowerCase() !== q.entry.word.toLowerCase() && q.entry.tr[answerLang(lang, ui)].split('; ').includes(q.answer));
          }
        }
      }
    }
  }
});

test('a wrong letter never makes another known word', () => {
  const entry = { lang: 'en', word: 'hold', tr: {} };
  const known = new Set(['hold', 'held', 'cold', 'bold', 'hard']);
  for (let i = 0; i < 200; i++) {
    const q = letterQuestion(entry, known);
    for (const o of q.options) if (o !== q.answer) assert.ok(!known.has(q.before + o + q.after));
  }
  assert.equal(letterQuestion({ lang: 'uz', word: 'suzish kiyimi', tr: {} }, known), null);
});
