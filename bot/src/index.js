// Local runner: long polling. In production (Vercel) the same bot runs in
// webhook mode inside the API server (server/src/routes/telegram.js).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createBot } from './bot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN || BOT_TOKEN === 'your_telegram_bot_token_here') {
  console.error('❌ TELEGRAM_BOT_TOKEN is missing in .env. Obtain a token from @BotFather.');
  process.exit(1);
}

const prisma = new PrismaClient();
const bot = createBot({
  token: BOT_TOKEN,
  prisma,
  miniAppUrl: process.env.MINI_APP_URL || '',
  adminTelegramIds: (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
});

// Polling and a webhook cannot be active at the same time.
await bot.telegram.deleteWebhook();
console.log('🤖 Marvel Comics Telegram Bot is running (long polling)...');
bot.launch();

async function shutdown(signal) {
  console.log(`Stopping bot (${signal})...`);
  bot.stop(signal);
  await prisma.$disconnect();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
