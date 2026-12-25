import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The .env file lives at the repository root (server/src/config -> ../../../.env).
dotenv.config({ path: path.resolve(__dirname, '../../../.env'), quiet: true });

const parseAdminIds = (val = '') =>
  val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicServerUrl: process.env.PUBLIC_SERVER_URL || 'http://localhost:4000',
  databaseUrl: process.env.DATABASE_URL || '',

  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramAuthMaxAgeSeconds: Number(process.env.TELEGRAM_AUTH_MAX_AGE_SECONDS || 86400),
  adminTelegramIds: parseAdminIds(process.env.ADMIN_TELEGRAM_IDS || ''),
  adminApiKey: process.env.ADMIN_API_KEY || '',

  devBypassTelegramAuth:
    process.env.DEV_BYPASS_TELEGRAM_AUTH === 'true' &&
    (process.env.NODE_ENV || 'development') !== 'production',
  devTelegramUserId: process.env.DEV_TELEGRAM_USER_ID || '123456789',

  aiTextProvider: (process.env.AI_TEXT_PROVIDER || 'openai').toLowerCase(),
  aiImageProvider: (process.env.AI_IMAGE_PROVIDER || 'openai').toLowerCase(),
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiTextModel: process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini',
  openaiImageModel: process.env.OPENAI_IMAGE_MODEL || 'dall-e-3',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash',
  geminiImageModel: process.env.GEMINI_IMAGE_MODEL || 'imagen-3.0-generate-002',
  // Vercel AI Gateway: AI_GATEWAY_API_KEY, or the Vercel Function's OIDC token
  // when AI_TEXT_PROVIDER / AI_IMAGE_PROVIDER is "gateway".
  aiGatewayApiKey: process.env.AI_GATEWAY_API_KEY || '',
  aiGatewayTextModel: process.env.AI_GATEWAY_TEXT_MODEL || 'google/gemini-2.5-flash',
  aiGatewayImageModel: process.env.AI_GATEWAY_IMAGE_MODEL || 'bfl/flux-3-image-klein',

  marvelPublicKey: process.env.MARVEL_PUBLIC_KEY || '',
  marvelPrivateKey: process.env.MARVEL_PRIVATE_KEY || '',

  aiRateLimitWindowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  aiRateLimitMaxRequests: Number(process.env.AI_RATE_LIMIT_MAX_REQUESTS || 10),
};

