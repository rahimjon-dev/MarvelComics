// Telegram Mini App integration. telegram-web-app.js is loaded in index.html
// and exposes window.Telegram.WebApp. Every helper is a safe no-op when the
// site is opened in a normal browser.

const APP_BG = '#090909';

function tg() {
  return typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
}

function supports(version) {
  try {
    return Boolean(tg()?.isVersionAtLeast?.(version));
  } catch {
    return false;
  }
}

export function isTelegramMiniApp() {
  return Boolean(tg()?.initData);
}

// Telegram themeParams -> data attributes / CSS. telegram-web-app.js already
// exposes them as --tg-theme-* CSS variables and the safe-area insets as
// --tg-safe-area-inset-* / --tg-content-safe-area-inset-*. The Marvel UI keeps
// its own dark palette; Telegram's header, background and bottom bar are
// painted to match it.
function applyTheme() {
  const app = tg();
  if (!app) return;
  const root = document.documentElement;
  root.dataset.tgColorScheme = app.colorScheme || 'dark';
  root.classList.toggle('tg-mini-app', isTelegramMiniApp());
  try {
    if (supports('6.1')) {
      app.setHeaderColor(APP_BG);
      app.setBackgroundColor(APP_BG);
    }
    if (supports('7.10')) app.setBottomBarColor(APP_BG);
  } catch {
    // Older clients
  }
}

export function initTelegramApp() {
  const app = tg();
  if (!app) return;
  try {
    app.ready();
    app.expand();
    // Vertical swipes would close the app while scrolling comic pages.
    if (supports('7.7')) app.disableVerticalSwipes();
    applyTheme();
    app.onEvent('themeChanged', applyTheme);
  } catch {
    // Safe fallback when opened outside Telegram WebView
  }
}

export function closeTelegramApp() {
  try {
    tg()?.close();
  } catch {
    // Ignore
  }
}

export function getTelegramInitData() {
  return tg()?.initData || '';
}

export function getTelegramUserUnsafe() {
  return tg()?.initDataUnsafe?.user || null;
}

export function hapticImpact(style = 'light') {
  try {
    if (supports('6.1')) tg().HapticFeedback.impactOccurred(style);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticNotification(type = 'success') {
  try {
    if (supports('6.1')) tg().HapticFeedback.notificationOccurred(type);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticSelection() {
  try {
    if (supports('6.1')) tg().HapticFeedback.selectionChanged();
  } catch {
    // Ignore outside Telegram
  }
}

/** Shows Telegram's native BackButton and calls onBack when pressed. Returns a cleanup. */
export function bindTelegramBackButton(onBack) {
  const btn = supports('6.1') ? tg()?.BackButton : null;
  if (!btn) return () => {};
  const handler = () => {
    hapticImpact('light');
    onBack();
  };
  btn.onClick(handler);
  btn.show();
  return () => {
    try {
      btn.offClick(handler);
      btn.hide();
    } catch {
      // Ignore
    }
  };
}
