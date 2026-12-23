// Configures the bot on Telegram's side (run once after deploy, or whenever
// MINI_APP_URL changes):
//   - persistent menu button "🦸 Marvel Comics" opening the Mini App (setChatMenuButton)
//   - bot commands in English, Uzbek and Russian (setMyCommands)
//   - update delivery: webhook on the deployed API, or long polling
//
// Usage (reads TELEGRAM_BOT_TOKEN and MINI_APP_URL from the root .env):
//   node bot/scripts/setup-telegram.js --webhook   # production (Vercel)
//   node bot/scripts/setup-telegram.js --polling   # local `npm run dev:bot`
//   node bot/scripts/setup-telegram.js             # menu + commands only
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { webhookSecret } from '../src/bot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const token = process.env.TELEGRAM_BOT_TOKEN;
const miniAppUrl = process.env.MINI_APP_URL;
if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
if (!miniAppUrl?.startsWith('https://')) throw new Error('MINI_APP_URL must be an https:// URL');

async function call(method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method}: ${json.description}`);
  return json.result;
}

const COMMANDS = {
  en: [
    ['start', 'Start / restart the bot'],
    ['app', 'Open Marvel Comics'],
    ['language', 'Change language'],
    ['help', 'Help'],
  ],
  uz: [
    ['start', 'Botni boshlash'],
    ['app', 'Marvel Comics ni ochish'],
    ['language', 'Tilni o‘zgartirish'],
    ['help', 'Yordam'],
  ],
  ru: [
    ['start', 'Запустить бота'],
    ['app', 'Открыть Marvel Comics'],
    ['language', 'Сменить язык'],
    ['help', 'Помощь'],
  ],
};

const me = await call('getMe');
console.log(`Bot: @${me.username}`);

await call('setChatMenuButton', {
  menu_button: { type: 'web_app', text: '🦸 Marvel Comics', web_app: { url: miniAppUrl } },
});
console.log(`✔ Menu button "🦸 Marvel Comics" -> ${miniAppUrl}`);

for (const [lang, list] of Object.entries(COMMANDS)) {
  const commands = list.map(([command, description]) => ({ command, description }));
  await call('setMyCommands', lang === 'en' ? { commands } : { commands, language_code: lang });
}
console.log('✔ Commands: /start /app /language /help (en, uz, ru)');

if (process.argv.includes('--webhook')) {
  const url = new URL('/api/telegram/webhook', process.env.WEBHOOK_BASE_URL || miniAppUrl).href;
  await call('setWebhook', {
    url,
    secret_token: webhookSecret(token),
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: false,
  });
  console.log(`✔ Webhook -> ${url}`);
} else if (process.argv.includes('--polling')) {
  await call('deleteWebhook');
  console.log('✔ Webhook removed (long polling mode)');
}
