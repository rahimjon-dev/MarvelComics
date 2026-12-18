import WebApp from '@twa-dev/sdk';

export function initTelegramApp() {
  try {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      WebApp.ready();
      WebApp.expand();
      WebApp.setHeaderColor('#090909');
      WebApp.setBackgroundColor('#090909');
    }
  } catch {
    // Safe fallback when opened outside Telegram WebView
  }
}

export function getTelegramInitData() {
  try {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.initData) {
      return window.Telegram.WebApp.initData;
    }
  } catch {
    // Ignore
  }
  return '';
}

export function getTelegramUserUnsafe() {
  try {
    return window.Telegram?.WebApp?.initDataUnsafe?.user || null;
  } catch {
    return null;
  }
}

export function hapticImpact(style = 'light') {
  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticNotification(type = 'success') {
  try {
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(type);
  } catch {
    // Ignore outside Telegram
  }
}

export function bindTelegramBackButton(onBack) {
  try {
    const btn = window.Telegram?.WebApp?.BackButton;
    if (!btn) return () => {};
    btn.show();
    btn.onClick(onBack);
    return () => {
      try {
        btn.offClick(onBack);
        btn.hide();
      } catch {
        // Ignore
      }
    };
  } catch {
    return () => {};
  }
}

