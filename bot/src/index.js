import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Telegraf } from 'telegraf';
import { PrismaClient } from '@prisma/client';
import { translate } from '../../shared/i18n/index.js';
import {
  buildLanguageKeyboard,
  buildOpenMiniAppKeyboard,
  handleLanguageSelection,
  handleNameSubmission,
  handleStartCommand,
} from './onboarding.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const MINI_APP_URL = process.env.MINI_APP_URL || '';
const ADMIN_TELEGRAM_IDS = (process.env.ADMIN_TELEGRAM_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (!BOT_TOKEN || BOT_TOKEN === 'your_telegram_bot_token_here') {
  console.error('❌ TELEGRAM_BOT_TOKEN is missing in .env. Obtain a token from @BotFather.');
  process.exit(1);
}

const prisma = new PrismaClient();
const bot = new Telegraf(BOT_TOKEN);

bot.start(async (ctx) => {
  try {
    const res = await handleStartCommand({
      prisma,
      tgUser: ctx.from,
      adminTelegramIds: ADMIN_TELEGRAM_IDS,
    });
    await ctx.reply(res.text, {
      parse_mode: 'Markdown',
      reply_markup: { inline_keyboard: res.inlineKeyboard },
    });
  } catch (err) {
    console.error('[Bot /start error]', err);
    await ctx.reply('Failed to start onboarding. Please try /start again.');
  }
});

bot.command('language', async (ctx) => {
  try {
    const user = await prisma.user.findUnique({
      where: { telegramId: String(ctx.from.id) },
    });
    const lang = user?.language || 'en';
    await ctx.reply(translate(lang, 'bot.changeLanguagePrompt'), {
      reply_markup: { inline_keyboard: buildLanguageKeyboard('lang:') },
    });
  } catch (err) {
    console.error('[Bot /language error]', err);
  }
});

bot.command('app', async (ctx) => {
  const user = await prisma.user.findUnique({
    where: { telegramId: String(ctx.from.id) },
  });
  const lang = user?.language || 'en';
  await ctx.reply(translate(lang, 'bot.openAppButton'), {
    reply_markup: { inline_keyboard: buildOpenMiniAppKeyboard(MINI_APP_URL, lang) },
  });
});

bot.command('help', async (ctx) => {
  const user = await prisma.user.findUnique({
    where: { telegramId: String(ctx.from.id) },
  });
  const lang = user?.language || 'en';
  await ctx.reply(translate(lang, 'bot.helpText'));
});

bot.action(/^lang:(uz|ru|en)$/, async (ctx) => {
  try {
    await ctx.answerCbQuery();
    const lang = ctx.match[1];
    const res = await handleLanguageSelection({
      prisma,
      tgUser: ctx.from,
      lang,
    });

    if (res.mode === 'updated') {
      await ctx.editMessageText(res.text, {
        reply_markup: { inline_keyboard: buildOpenMiniAppKeyboard(MINI_APP_URL, lang) },
      });
      return;
    }

    await ctx.editMessageText(res.text, {
      ...(res.inlineKeyboard?.length
        ? { reply_markup: { inline_keyboard: res.inlineKeyboard } }
        : {}),
    });
  } catch (err) {
    console.error('[Bot lang action error]', err);
  }
});

bot.action('use_tg_name', async (ctx) => {
  try {
    await ctx.answerCbQuery();
    const suggestedName =
      [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' ').trim() ||
      ctx.from.username ||
      'Hero';

    const res = await handleNameSubmission({
      prisma,
      tgUser: ctx.from,
      rawName: suggestedName,
      miniAppUrl: MINI_APP_URL,
    });

    if (!res.valid) {
      return ctx.reply(res.text);
    }

    await ctx.editMessageText(res.text, {
      parse_mode: 'Markdown',
      reply_markup: { inline_keyboard: res.inlineKeyboard },
    });
  } catch (err) {
    console.error('[Bot use_tg_name error]', err);
  }
});

bot.action('open_app_unconfigured', async (ctx) => {
  await ctx.answerCbQuery(
    'Set an HTTPS MINI_APP_URL in .env to launch the Telegram Mini App button.',
    { show_alert: true },
  );
});

bot.on('text', async (ctx) => {
  try {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return;

    const telegramId = String(ctx.from.id);
    const existing = await prisma.user.findUnique({ where: { telegramId } });

    if (!existing || existing.onboardingState === 'AWAITING_LANGUAGE') {
      const res = await handleStartCommand({
        prisma,
        tgUser: ctx.from,
        adminTelegramIds: ADMIN_TELEGRAM_IDS,
      });
      return ctx.reply(res.text, {
        parse_mode: 'Markdown',
        reply_markup: { inline_keyboard: res.inlineKeyboard },
      });
    }

    if (existing.onboardingState === 'AWAITING_NAME') {
      const res = await handleNameSubmission({
        prisma,
        tgUser: ctx.from,
        rawName: text,
        miniAppUrl: MINI_APP_URL,
      });

      if (!res.valid) {
        return ctx.reply(res.text);
      }

      return ctx.reply(res.text, {
        parse_mode: 'Markdown',
        reply_markup: { inline_keyboard: res.inlineKeyboard },
      });
    }

    // Already onboarded: show quick launch button
    const lang = existing.language || 'en';
    await ctx.reply(
      translate(lang, 'bot.onboardingComplete', {
        name: existing.displayName || ctx.from.first_name || 'Hero',
        language: lang.toUpperCase(),
      }),
      {
        parse_mode: 'Markdown',
        reply_markup: { inline_keyboard: buildOpenMiniAppKeyboard(MINI_APP_URL, lang) },
      },
    );
  } catch (err) {
    console.error('[Bot text error]', err);
  }
});

bot.launch().then(() => {
  console.log('🤖 Marvel Comics Telegram Bot is running (long polling)...');
});

async function shutdown(signal) {
  console.log(`Stopping bot (${signal})...`);
  bot.stop(signal);
  await prisma.$disconnect();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

