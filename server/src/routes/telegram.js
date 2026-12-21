import crypto from 'node:crypto';
import { Router } from 'express';
import { createBot } from '../../../bot/src/bot.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

export const telegramRouter = Router();

// Secret Telegram sends in X-Telegram-Bot-Api-Secret-Token, derived from the
// bot token so no extra env var is needed. Use the same value in setWebhook.
export function webhookSecret(token = env.telegramBotToken) {
  return crypto.createHash('sha256').update(`webhook:${token}`).digest('hex').slice(0, 48);
}

function safeEqual(a = '', b = '') {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

let bot = null;

function getBot() {
  if (!bot) {
    bot = createBot({
      token: env.telegramBotToken,
      prisma,
      miniAppUrl: process.env.MINI_APP_URL || '',
      adminTelegramIds: env.adminTelegramIds,
    });
    bot.catch((err) => console.error('[Bot handler error]', err));
  }
  return bot;
}

telegramRouter.post('/telegram/webhook', async (req, res) => {
  if (!env.telegramBotToken) {
    return res.status(503).json({ error: 'TELEGRAM_BOT_TOKEN is not configured' });
  }
  if (!safeEqual(req.get('x-telegram-bot-api-secret-token'), webhookSecret())) {
    return res.status(401).json({ error: 'Invalid webhook secret' });
  }
  try {
    // Finish handling before responding: the serverless function is frozen
    // after the response is sent.
    await getBot().handleUpdate(req.body);
  } catch (err) {
    console.error('[Telegram webhook error]', err);
  }
  // Always 200 so Telegram does not keep re-sending a failing update.
  return res.sendStatus(200);
});
