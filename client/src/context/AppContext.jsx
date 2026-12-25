import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translate } from '@shared/i18n/index.js';
import { api } from '../lib/api.js';
import { getTelegramInitData, getTelegramUserUnsafe, initTelegramApp } from '../lib/telegram.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const authenticate = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    const initData = getTelegramInitData();
    // Opened in a normal browser: there is no Telegram identity to verify, so
    // show the "Open in Telegram" screen without calling the API. (In local
    // development the request still goes out so DEV_BYPASS_TELEGRAM_AUTH works.)
    if (!initData && !import.meta.env.DEV) {
      setAuthError({ status: 401, code: 'INIT_DATA_MISSING', message: 'Not opened inside Telegram' });
      setAuthLoading(false);
      return;
    }
    try {
      // Raw initData is verified on the server (HMAC-SHA256 with the bot token).
      // It is also sent in the x-telegram-init-data header by api.js.
      const data = await api.post('/auth/telegram', { initData });
      setUser(data.user);
    } catch (err) {
      setAuthError({
        status: err.status ?? 0,
        code: err.code || null,
        message: err.message || 'Failed to authenticate Telegram Mini App',
      });
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    initTelegramApp();
    authenticate();
  }, [authenticate]);

  // Before login (e.g. on the error screen) use Telegram's UI language for
  // display only; it is never used for authentication.
  const tgLang = getTelegramUserUnsafe()?.language_code?.slice(0, 2);
  const language = user?.language || (['uz', 'ru', 'en'].includes(tgLang) ? tgLang : 'en');

  const t = useCallback(
    (key, vars) => translate(language, key, vars),
    [language],
  );

  const updateProfile = useCallback(
    async (patch) => {
      const data = await api.patch('/me', patch);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        language,
        t,
        authLoading,
        authError,
        retryAuth: authenticate,
        updateProfile,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications Container */}
      <div className="fixed bottom-20 left-1/2 z-50 flex w-[92%] max-w-md -translate-x-1/2 flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md transition-all ${
              toast.type === 'error'
                ? 'border-red-500/40 bg-red-950/90 text-red-100'
                : toast.type === 'success'
                  ? 'border-emerald-500/40 bg-[#141414]/95 text-emerald-300'
                  : 'border-white/15 bg-[#1C1C1C]/95 text-white'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

