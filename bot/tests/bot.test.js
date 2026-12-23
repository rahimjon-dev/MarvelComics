import test from 'node:test';
import assert from 'node:assert/strict';
import {
  handleStartCommand,
  handleLanguageSelection,
  handleNameSubmission,
} from '../src/onboarding.js';

function createMockPrisma() {
  const store = new Map();
  return {
    user: {
      async findUnique({ where }) {
        return store.get(where.telegramId) || null;
      },
      async upsert({ where, update, create }) {
        const prev = store.get(where.telegramId);
        const next = prev ? { ...prev, ...update } : { id: 'u_1', ...create };
        store.set(where.telegramId, next);
        return next;
      },
    },
  };
}

test('full multilingual onboarding flow (uz -> name -> Open Marvel Comics button)', async () => {
  const prisma = createMockPrisma();
  const tgUser = { id: 555001, first_name: 'Aziz', username: 'aziz_dev' };

  const step1 = await handleStartCommand({ prisma, tgUser });
  assert.equal(step1.user.onboardingState, 'AWAITING_LANGUAGE');
  assert.equal(step1.inlineKeyboard[0].length, 3);

  const step2 = await handleLanguageSelection({ prisma, tgUser, lang: 'uz' });
  assert.equal(step2.mode, 'awaiting_name');
  assert.equal(step2.user.language, 'uz');
  assert.equal(step2.user.onboardingState, 'AWAITING_NAME');
  assert.match(step2.text, /ism/i);

  const badName = await handleNameSubmission({
    prisma,
    tgUser,
    rawName: 'A',
    miniAppUrl: 'https://marvel.example.com',
  });
  assert.equal(badName.valid, false);

  const step3 = await handleNameSubmission({
    prisma,
    tgUser,
    rawName: 'Azizbek',
    miniAppUrl: 'https://marvel.example.com',
  });
  assert.equal(step3.valid, true);
  assert.equal(step3.user.displayName, 'Azizbek');
  assert.equal(step3.user.onboardingCompleted, true);
  assert.equal(step3.inlineKeyboard[0][0].web_app.url, 'https://marvel.example.com');
  assert.match(step3.inlineKeyboard[0][0].text, /Open Marvel Comics/);
});


test('/start resumes onboarding instead of restarting it', async () => {
  const prisma = createMockPrisma();
  const tgUser = { id: 555002, first_name: 'Lola' };
  const url = 'https://marvelcomics-dusky.vercel.app/';

  const first = await handleStartCommand({ prisma, tgUser, miniAppUrl: url });
  assert.equal(first.mode, 'awaiting_language');

  await handleLanguageSelection({ prisma, tgUser, lang: 'ru' });
  const afterLang = await handleStartCommand({ prisma, tgUser, miniAppUrl: url });
  assert.equal(afterLang.mode, 'awaiting_name');
  assert.equal(afterLang.user.language, 'ru');

  await handleNameSubmission({ prisma, tgUser, rawName: 'Lola', miniAppUrl: url });
  const done = await handleStartCommand({ prisma, tgUser, miniAppUrl: url });
  assert.equal(done.mode, 'completed');
  assert.equal(done.user.onboardingState, 'COMPLETED');
  assert.deepEqual(done.inlineKeyboard, [
    [{ text: '🦸 Open Marvel Comics', web_app: { url } }],
  ]);
});
