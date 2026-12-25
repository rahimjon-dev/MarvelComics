import crypto from 'node:crypto';
import { verifyTelegramInitData } from '../../../shared/telegramAuth.js';
import { SUPPORTED_LANGUAGES } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

// Raw Telegram.WebApp.initData from the `x-telegram-init-data` header,
// `Authorization: tma <initData>`, or a JSON body field `initData`.
// Identity always comes from the verified initData, never from user IDs
// sent by the client.
function extractInitData(req) {
  const headerVal = req.headers['x-telegram-init-data'];
  if (typeof headerVal === 'string' && headerVal.trim()) {
    return headerVal.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('tma ')) {
    return authHeader.slice(4).trim();
  }
  const bodyVal = req.body?.initData;
  if (typeof bodyVal === 'string' && bodyVal.trim()) {
    return bodyVal.trim();
  }
  return '';
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

function authError(message, status, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function normalizeLanguage(langCode) {
  if (!langCode || typeof langCode !== 'string') return 'en';
  const short = langCode.toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(short) ? short : 'en';
}

export async function resolveUserFromRequest(req, deps = {}) {
  const db = deps.prisma || prisma;
  const config = deps.env || env;

  const initData = extractInitData(req);
  let tgUser = null;
  let isDevBypass = false;

  if (initData) {
    const verification = verifyTelegramInitData(
      initData,
      config.telegramBotToken,
      config.telegramAuthMaxAgeSeconds,
    );
    if (!verification.valid) {
      const code = verification.code || 'INIT_DATA_INVALID';
      // Log the reason only, never initData or the token.
      console.warn(`[Auth] Telegram initData rejected: ${code} (${req.method} ${req.originalUrl || req.url})`);
      if (code === 'SERVER_MISCONFIGURED') {
        throw authError('Server is missing TELEGRAM_BOT_TOKEN', 500, code);
      }
      throw authError(verification.error || 'Unauthorized Telegram session', 401, code);
    }
    tgUser = verification.user;
  } else if (config.devBypassTelegramAuth) {
    isDevBypass = true;
    tgUser = {
      id: config.devTelegramUserId,
      first_name: 'Peter',
      last_name: 'Parker',
      username: 'dev_spiderman',
      language_code: 'en',
    };
  } else {
    throw authError('Missing Telegram WebApp initData', 401, 'INIT_DATA_MISSING');
  }

  const telegramId = String(tgUser.id);
  const shouldBeAdmin = config.adminTelegramIds.includes(telegramId);
  const defaultDisplayName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim() || tgUser.username || `Hero ${telegramId.slice(-4)}`;

  const existing = await db.user.findUnique({ where: { telegramId } });

  let user;
  if (existing) {
    const updates = {};
    if (tgUser.username !== undefined && tgUser.username !== existing.username) {
      updates.username = tgUser.username || null;
    }
    if (tgUser.first_name !== undefined && tgUser.first_name !== existing.firstName) {
      updates.firstName = tgUser.first_name || null;
    }
    if (tgUser.last_name !== undefined && tgUser.last_name !== existing.lastName) {
      updates.lastName = tgUser.last_name || null;
    }
    if (tgUser.photo_url && tgUser.photo_url !== existing.photoUrl) {
      updates.photoUrl = tgUser.photo_url;
    }
    if (shouldBeAdmin && existing.role !== 'ADMIN') {
      updates.role = 'ADMIN';
    }
    user = Object.keys(updates).length
      ? await db.user.update({ where: { id: existing.id }, data: updates })
      : existing;
  } else {
    try {
      user = await db.user.create({
        data: {
          telegramId,
          username: tgUser.username || null,
          firstName: tgUser.first_name || null,
          lastName: tgUser.last_name || null,
          displayName: defaultDisplayName,
          photoUrl: tgUser.photo_url || null,
          language: normalizeLanguage(tgUser.language_code),
          role: shouldBeAdmin ? 'ADMIN' : 'USER',
          onboardingState: 'COMPLETED',
          onboardingCompleted: true,
        },
      });
    } catch (err) {
      // A parallel first request for the same Telegram user created it a moment ago.
      if (err?.code !== 'P2002') throw err;
      user = await db.user.findUnique({ where: { telegramId } });
      if (!user) throw err;
    }
  }

  return { user, isDevBypass };
}

export function createAuthMiddlewares(deps = {}) {
  const authenticateTelegram = async (req, res, next) => {
    try {
      const { user, isDevBypass } = await resolveUserFromRequest(req, deps);
      req.user = user;
      req.isDevBypass = isDevBypass;
      next();
    } catch (err) {
      // Auth failures carry a status/code; anything else (e.g. database
      // unavailable) goes to the error handler instead of looking like a 401.
      if (!err.status) return next(err);
      return res.status(err.status).json({
        error: err.message || 'Authentication failed',
        ...(err.code ? { code: err.code } : {}),
      });
    }
  };

  const optionalTelegramAuth = async (req, res, next) => {
    const initData = extractInitData(req);
    const config = deps.env || env;
    if (!initData && !config.devBypassTelegramAuth) {
      req.user = null;
      return next();
    }
    try {
      const { user, isDevBypass } = await resolveUserFromRequest(req, deps);
      req.user = user;
      req.isDevBypass = isDevBypass;
    } catch {
      req.user = null;
    }
    next();
  };

  const requireAdmin = async (req, res, next) => {
    const config = deps.env || env;
    const apiKey = req.headers['x-admin-api-key'];
    if (config.adminApiKey && typeof apiKey === 'string' && safeEqual(apiKey, config.adminApiKey)) {
      return next();
    }
    try {
      if (!req.user) {
        const { user } = await resolveUserFromRequest(req, deps);
        req.user = user;
      }
      if (req.user?.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      next();
    } catch (err) {
      res.status(err.status || 401).json({ error: err.message || 'Admin authorization failed' });
    }
  };

  return { authenticateTelegram, optionalTelegramAuth, requireAdmin };
}

export const { authenticateTelegram, optionalTelegramAuth, requireAdmin } = createAuthMiddlewares();

