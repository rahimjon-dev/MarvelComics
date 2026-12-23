import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyTelegramInitData } from '../telegramAuth.js';
import { translate } from '../i18n/index.js';
import { COMIC_CATEGORIES, AI_ART_STYLES } from '../constants.js';

function signTelegramInitData(params, botToken) {
  const entries = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  const search = new URLSearchParams({ ...params, hash });
  return search.toString();
}

test('verifyTelegramInitData validates authentic signed payload', () => {
  const botToken = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';
  const authDate = Math.floor(Date.now() / 1000);
  const user = { id: 987654321, first_name: 'Peter', last_name: 'Parker', username: 'spidey' };
  const raw = signTelegramInitData({ auth_date: String(authDate), user: JSON.stringify(user) }, botToken);

  const result = verifyTelegramInitData(raw, botToken, 3600);
  assert.equal(result.valid, true);
  assert.equal(result.user.id, 987654321);
  assert.equal(result.user.username, 'spidey');
});

test('verifyTelegramInitData rejects tampered payload', () => {
  const botToken = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';
  const authDate = Math.floor(Date.now() / 1000);
  const user = { id: 987654321, first_name: 'Peter' };
  const raw = signTelegramInitData({ auth_date: String(authDate), user: JSON.stringify(user) }, botToken);
  const tampered = raw.replace('Peter', 'Tony');

  const result = verifyTelegramInitData(tampered, botToken, 3600);
  assert.equal(result.valid, false);
});

test('verifyTelegramInitData rejects expired payload', () => {
  const botToken = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';
  const expiredDate = Math.floor(Date.now() / 1000) - 100000;
  const user = { id: 987654321, first_name: 'Peter' };
  const raw = signTelegramInitData({ auth_date: String(expiredDate), user: JSON.stringify(user) }, botToken);

  const result = verifyTelegramInitData(raw, botToken, 3600);
  assert.equal(result.valid, false);
  assert.match(result.error, /expired/i);
});

test('translations support en, ru, uz with variable interpolation', () => {
  assert.equal(translate('en', 'reader.pageOf', { current: 2, total: 10 }), 'Page 2 of 10');
  assert.equal(translate('ru', 'reader.pageOf', { current: 2, total: 10 }), 'Страница 2 из 10');
  assert.equal(translate('uz', 'reader.pageOf', { current: 2, total: 10 }), '2-sahifa / 10');
});

test('catalog constants contain all 15 categories and 5 AI art styles', () => {
  assert.equal(COMIC_CATEGORIES.length, 15);
  assert.equal(AI_ART_STYLES.length, 5);
});


test('verifyTelegramInitData returns distinct codes for missing, forged, expired and misconfigured', () => {
  const botToken = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';
  const user = JSON.stringify({ id: 42, first_name: 'Wanda' });
  const now = Math.floor(Date.now() / 1000);

  assert.equal(verifyTelegramInitData('', botToken).code, 'INIT_DATA_MISSING');
  assert.equal(verifyTelegramInitData('auth_date=1', '').code, 'SERVER_MISCONFIGURED');

  const forged = signTelegramInitData({ auth_date: String(now), user }, 'other:token');
  assert.equal(verifyTelegramInitData(forged, botToken).code, 'INIT_DATA_INVALID');

  // Signed correctly but with a user id changed afterwards.
  const tampered = signTelegramInitData({ auth_date: String(now), user }, botToken).replace('42', '43');
  assert.equal(verifyTelegramInitData(tampered, botToken).code, 'INIT_DATA_INVALID');

  const old = signTelegramInitData({ auth_date: String(now - 2 * 86400), user }, botToken);
  assert.equal(verifyTelegramInitData(old, botToken, 86400).code, 'INIT_DATA_EXPIRED');
});
