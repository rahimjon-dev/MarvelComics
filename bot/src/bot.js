import crypto from 'node:crypto';
import { Telegraf } from 'telegraf';
import { translate } from '../../shared/i18n/index.js';
import {
  buildLanguageKeyboard,
  buildOpenMiniAppKeyboard,
  handleLanguageSelection,
  handleNameSubmission,
  handleStartCommand,
} from './onboarding.js';

/**
 * Secret Telegram sends in the X-Telegram-Bot-Api-Secret-Token header for
 * webhook updates. Derived from the bot token, so no extra env var is needed.
 */
export function webhookSecret(token) {
  return crypto.createHash('sha256').update(`webhook:${token}`).digest('hex').slice(0, 48);
}

/**
 * Builds the Telegraf bot with all handlers. Used by the local long-polling
 * runner (bot/src/index.js) and by the API server webhook (Vercel).
 */
export function createBot({ token, prisma, miniAppUrl = '', adminTelegramIds = [] }) {
  const MINI_APP_URL = miniAppUrl;
  const ADMIN_TELEGRAM_IDS = adminTelegramIds;
  const bot = new Telegraf(token);

  bot.start(async (ctx) => {
    try {
      const res = await handleStartCommand({
        prisma,
        tgUser: ctx.from,
        adminTelegramIds: ADMIN_TELEGRAM_IDS,
        miniAppUrl: MINI_APP_URL,
      });
      await ctx.reply(res.text, {
        parse_mode: 'Markdown',
        ...(res.inlineKeyboard?.length ? { reply_markup: { inline_keyboard: res.inlineKeyboard } } : {}),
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
        ...(res.inlineKeyboard?.length ? { reply_markup: { inline_keyboard: res.inlineKeyboard } } : {}),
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
          miniAppUrl: MINI_APP_URL,
        });
        return ctx.reply(res.text, {
          parse_mode: 'Markdown',
          ...(res.inlineKeyboard?.length ? { reply_markup: { inline_keyboard: res.inlineKeyboard } } : {}),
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
          ...(res.inlineKeyboard?.length ? { reply_markup: { inline_keyboard: res.inlineKeyboard } } : {}),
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

  return bot;
}
