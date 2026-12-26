// Quiz questions, made in the browser from the word list of a level.
import { shuffle } from './dict.js';

export const QUIZ_SIZE = 10;
const OTHER = { en: ['uz', 'ru'], ru: ['uz', 'en'], uz: ['ru', 'en'] };
const VOWELS = { en: 'aeiou', ru: 'аеиоуыэюя', uz: 'aeiou' };
const CONSONANTS = { en: 'bcdfghklmnprstvwy', ru: 'бвгдзжклмнпрстфхцчш', uz: 'bdfghjklmnpqrstvxyz' };

/** The language answers are given in: the interface language, or another if that one is being learned. */
export const answerLang = (lang, ui) => (ui === lang ? OTHER[lang][0] : ui);

const parts = (s) => (s || '').toLowerCase().split('; ').filter(Boolean);
const meanings = (e) => new Set(Object.values(e.tr).flatMap(parts));

/** Four translations, one of them right. Words that share a meaning are never offered together. */
export function choiceQuestion(entry, list, to) {
  const right = entry.tr[to].split('; ')[0];
  if (right.toLowerCase() === entry.word.toLowerCase()) return null; // "sport" = "sport" asks nothing
  const taken = meanings(entry);
  const options = [right];
  for (const other of [...shuffle(list.filter((e) => e.pos === entry.pos)), ...shuffle(list)]) {
    if (options.length === 4) break;
    if (other.word === entry.word || !other.tr[to] || [...meanings(other)].some((m) => taken.has(m))) continue;
    options.push(other.tr[to].split('; ')[0]);
    meanings(other).forEach((m) => taken.add(m));
  }
  return { kind: 'choice', entry, options: shuffle(options), answer: right };
}

/** "h_ld": one letter is missing, and no wrong option makes another word of the list. */
export function letterQuestion(entry, known) {
  const { word, lang } = entry;
  const lower = word.toLowerCase();
  const places = [...lower].map((ch, i) => i).filter((i) => i > 0 && (VOWELS[lang] + CONSONANTS[lang]).includes(lower[i]) && !/[‘’]/.test(lower[i + 1] || ''));
  if (word.length < 3 || word.includes(' ') || !places.length) return null;
  const at = shuffle(places)[0];
  const answer = lower[at];
  const pool = VOWELS[lang].includes(answer) ? VOWELS[lang] : CONSONANTS[lang];
  const wrong = shuffle([...pool]).filter((ch) => ch !== answer && !known.has(lower.slice(0, at) + ch + lower.slice(at + 1)));
  return { kind: 'letter', entry, before: word.slice(0, at), after: word.slice(at + 1), options: shuffle([answer, ...wrong.slice(0, 3)]), answer };
}

/** mode: 'choice', 'letter' or 'mix' */
export function makeQuiz(list, { ui, mode }) {
  const known = new Set(list.map((e) => e.word.toLowerCase()));
  const to = answerLang(list[0]?.lang, ui);
  const questions = [];
  for (const entry of shuffle(list.filter((e) => e.tr[to]))) {
    if (questions.length === QUIZ_SIZE) break;
    const letter = mode === 'letter' || (mode === 'mix' && questions.length % 2 === 1);
    const q = letter ? letterQuestion(entry, known) : choiceQuestion(entry, list, to);
    if (q?.options.length === 4) questions.push(q);
  }
  return questions;
}
