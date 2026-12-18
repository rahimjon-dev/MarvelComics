import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES } from '../../shared/constants.js';
import { translate } from '../../shared/i18n/index.js';

export function buildLanguageKeyboard(prefix = 'lang:') {
  return [
    [
      { text: '🇺🇿 O\'zbekcha', callback_data: `${prefix}uz` },
      { text: '🇷🇺 Русский', callback_data: `${prefix}ru` },
      { text: '🇬🇧 English', callback_data: `${prefix}en` },
    ],
  ];
}

export function buildOpenMiniAppKeyboard(miniAppUrl, lang = 'en') {
  const buttonText = translate(lang, 'bot.openAppButton');
  if (miniAppUrl && miniAppUrl.startsWith('https://')) {
    return [[{ text: `⚡ ${buttonText}`, web_app: { url: miniAppUrl } }]];
  }
  // Fallback URL button when HTTPS Mini App URL isn't configured yet
  return [[{ text: `⚡ ${buttonText}`, callback_data: 'open_app_unconfigured' }]];
}

export async function handleStartCommand({ prisma, tgUser, adminTelegramIds = [] }) {
  const telegramId = String(tgUser.id);
  const isAdmin = adminTelegramIds.includes(telegramId);

  const user = await prisma.user.upsert({
    where: { telegramId },
    update: {
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      onboardingState: 'AWAITING_LANGUAGE',
      ...(isAdmin ? { role: 'ADMIN' } : {}),
    },
    create: {
      telegramId,
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      language: 'en',
      role: isAdmin ? 'ADMIN' : 'USER',
      onboardingState: 'AWAITING_LANGUAGE',
      onboardingCompleted: false,
    },
  });

  const welcomeText = translate(user.language || 'en', 'bot.welcome');
  return {
    user,
    text: welcomeText,
    inlineKeyboard: buildLanguageKeyboard('lang:'),
  };
}

export async function handleLanguageSelection({ prisma, tgUser, lang }) {
  if (!SUPPORTED_LANGUAGES.includes(lang)) {
    return { error: 'Unsupported language' };
  }

  const telegramId = String(tgUser.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });

  const isSwitchingOnly = existing?.onboardingCompleted && existing.onboardingState === 'COMPLETED';

  const user = await prisma.user.upsert({
    where: { telegramId },
    update: {
      language: lang,
      onboardingState: isSwitchingOnly ? 'COMPLETED' : 'AWAITING_NAME',
    },
    create: {
      telegramId,
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      language: lang,
      onboardingState: 'AWAITING_NAME',
      onboardingCompleted: false,
    },
  });

  if (isSwitchingOnly) {
    const languageName = `${LANGUAGE_LABELS[lang].flag} ${LANGUAGE_LABELS[lang].nativeName}`;
    return {
      mode: 'updated',
      user,
      text: translate(lang, 'bot.languageUpdated', { language: languageName }),
    };
  }

  const suggestedName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
  const inlineKeyboard = suggestedName
    ? [[{ text: translate(lang, 'bot.useTelegramName', { name: suggestedName }), callback_data: 'use_tg_name' }]]
    : [];

  return {
    mode: 'awaiting_name',
    user,
    text: translate(lang, 'bot.askName'),
    inlineKeyboard,
  };
}

export async function handleNameSubmission({ prisma, tgUser, rawName, miniAppUrl }) {
  const telegramId = String(tgUser.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  const lang = existing?.language || 'en';

  const name = String(rawName || '').trim();
  if (name.length < 2 || name.length > 50) {
    return {
      valid: false,
      text: translate(lang, 'bot.invalidName'),
    };
  }

  const user = await prisma.user.upsert({
    where: { telegramId },
    update: {
      displayName: name,
      onboardingState: 'COMPLETED',
      onboardingCompleted: true,
    },
    create: {
      telegramId,
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      displayName: name,
      language: lang,
      onboardingState: 'COMPLETED',
      onboardingCompleted: true,
    },
  });

  const languageLabel = `${LANGUAGE_LABELS[lang].flag} ${LANGUAGE_LABELS[lang].nativeName}`;
  return {
    valid: true,
    user,
    text: translate(lang, 'bot.onboardingComplete', {
      name: user.displayName,
      language: languageLabel,
    }),
    inlineKeyboard: buildOpenMiniAppKeyboard(miniAppUrl, lang),
  };
}

