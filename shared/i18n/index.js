import { en } from './en.js';
import { ru } from './ru.js';
import { uz } from './uz.js';

export const translations = { en, ru, uz };

export function translate(lang, key, vars = {}) {
  const dict = translations[lang] || translations.en;
  const parts = key.split('.');
  let value = dict;
  for (const part of parts) {
    value = value?.[part];
  }
  if (typeof value !== 'string') {
    // Fallback to English
    let fallback = translations.en;
    for (const part of parts) {
      fallback = fallback?.[part];
    }
    value = typeof fallback === 'string' ? fallback : key;
  }
  return value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

