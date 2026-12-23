import crypto from 'node:crypto';

/**
 * Validates Telegram Mini App `initData` query string using HMAC-SHA256
 * according to Telegram Web Apps documentation:
 * secret_key = HMAC_SHA256("WebAppData", bot_token)
 * hash = HMAC_SHA256(secret_key, data_check_string)
 *
 * @param {string} initDataRaw Raw query string from window.Telegram.WebApp.initData
 * @param {string} botToken Telegram Bot Token (never exposed to client)
 * @param {number} maxAgeSeconds Maximum allowed age of auth_date (default 86400s)
 * @returns {{ valid: boolean, error?: string, user?: object, authDate?: number, params?: Record<string, string> }}
 */
export function verifyTelegramInitData(initDataRaw, botToken, maxAgeSeconds = 86400) {
  if (!initDataRaw || typeof initDataRaw !== 'string') {
    return { valid: false, code: 'INIT_DATA_MISSING', error: 'Missing Telegram initData' };
  }
  if (!botToken || typeof botToken !== 'string') {
    return { valid: false, code: 'SERVER_MISCONFIGURED', error: 'Server missing TELEGRAM_BOT_TOKEN' };
  }

  const searchParams = new URLSearchParams(initDataRaw);
  const hash = searchParams.get('hash');
  if (!hash) {
    return { valid: false, code: 'INIT_DATA_INVALID', error: 'Missing hash in Telegram initData' };
  }

  const entries = [];
  const paramsObj = {};
  for (const [key, value] of searchParams.entries()) {
    paramsObj[key] = value;
    if (key !== 'hash') {
      entries.push([key, value]);
    }
  }

  entries.sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const hashBuffer = Buffer.from(hash, 'hex');
  const computedBuffer = Buffer.from(computedHash, 'hex');

  if (
    hashBuffer.length !== computedBuffer.length ||
    !crypto.timingSafeEqual(hashBuffer, computedBuffer)
  ) {
    return { valid: false, code: 'INIT_DATA_INVALID', error: 'Invalid Telegram initData signature' };
  }

  const authDate = Number(paramsObj.auth_date || 0);
  if (!Number.isFinite(authDate) || authDate <= 0) {
    return { valid: false, code: 'INIT_DATA_INVALID', error: 'Invalid auth_date in Telegram initData' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (maxAgeSeconds > 0 && nowSeconds - authDate > maxAgeSeconds) {
    return { valid: false, code: 'INIT_DATA_EXPIRED', error: 'Telegram initData has expired' };
  }

  let user = null;
  if (paramsObj.user) {
    try {
      user = JSON.parse(paramsObj.user);
    } catch {
      return { valid: false, code: 'INIT_DATA_INVALID', error: 'Malformed user JSON in Telegram initData' };
    }
  }

  if (!user || !user.id) {
    return { valid: false, code: 'INIT_DATA_INVALID', error: 'Missing user payload in Telegram initData' };
  }

  return {
    valid: true,
    user,
    authDate,
    params: paramsObj,
  };
}

