import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { bindTelegramBackButton, closeTelegramApp, isTelegramMiniApp } from './lib/telegram.js';
import { Loader2, ShieldAlert } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { HeaderBar } from './components/HeaderBar.jsx';
import { BottomNav } from './components/BottomNav.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ExplorePage } from './pages/ExplorePage.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { CreatorPage } from './pages/CreatorPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { ComicDetailPage } from './pages/ComicDetailPage.jsx';
import { ReaderPage } from './pages/ReaderPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';

const BOT_URL = 'https://t.me/MarvelComics0_bot';

/** Maps an auth failure to a user-facing message group (authErrors.* in i18n). */
function classifyAuthError({ status, code }) {
  if (code === 'INIT_DATA_MISSING' || (!isTelegramMiniApp() && status === 401)) return 'notInTelegram';
  if (code === 'INIT_DATA_EXPIRED') return 'expired';
  if (code === 'NETWORK_ERROR' || status === 0) return 'network';
  if (code === 'API_UNREACHABLE' || status === 405 || status === 404) return 'apiUnreachable';
  if (code === 'DATABASE_UNAVAILABLE' || status === 503) return 'serverUnavailable';
  if (status === 401) return 'invalid';
  if (status === 403) return 'forbidden';
  return 'server';
}

// Bottom-nav tabs: no Telegram BackButton there (Telegram shows "Close").
const ROOT_TABS = new Set(['/', '/explore', '/library', '/creator', '/profile']);

/** Telegram's native BackButton on every inner page (comic, reader, admin). */
function useTelegramBackButton() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (ROOT_TABS.has(location.pathname)) return undefined;
    return bindTelegramBackButton(() => {
      // Go back in the app's own history; if the Mini App was opened directly
      // on this page, go to its logical parent instead.
      if ((window.history.state?.idx ?? 0) > 0) {
        navigate(-1);
        return;
      }
      const reader = location.pathname.match(/^\/read\/([^/]+)/);
      navigate(reader ? `/comics/${reader[1]}` : '/', { replace: true });
    });
  }, [location.pathname, navigate]);
}

function AppShell() {
  const { authLoading, authError, retryAuth, t } = useApp();
  const location = useLocation();
  const isReaderRoute = location.pathname.startsWith('/read/');
  useTelegramBackButton();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#090909] p-6 text-center">
        <div className="rounded bg-[#E62429] px-4 py-1.5 font-display text-3xl tracking-wider text-white shadow-marvel">
          MARVEL COMICS
        </div>
        <Loader2 className="h-7 w-7 animate-spin text-[#E62429]" />
        <p className="text-xs tracking-wide text-[#A1A1AA]">{t('common.loading')}</p>
      </div>
    );
  }

  if (authError) {
    const kind = classifyAuthError(authError);
    const inTelegram = isTelegramMiniApp();
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090909] p-6 text-center">
        <div className="max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#141414] p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E62429]/15 text-[#E62429]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl tracking-wide text-white">
            {t(`authErrors.${kind}.title`)}
          </h1>
          <p className="text-xs leading-relaxed text-[#A1A1AA]">{t(`authErrors.${kind}.text`)}</p>
          <p className="text-[10px] text-[#71717A]">
            {authError.status ? `HTTP ${authError.status}` : 'Network'}
            {authError.code ? ` · ${authError.code}` : ''}
          </p>
          {kind === 'notInTelegram' && (
            <a
              href={BOT_URL}
              className="block w-full rounded-xl border border-white/15 py-2.5 text-xs font-bold text-white"
            >
              {t('authErrors.openBot')}
            </a>
          )}
          {kind === 'expired' && inTelegram ? (
            <button
              type="button"
              onClick={closeTelegramApp}
              className="w-full rounded-xl bg-[#E62429] py-2.5 text-xs font-bold text-white"
            >
              {t('authErrors.closeAndReopen')}
            </button>
          ) : (
            <button
              type="button"
              onClick={retryAuth}
              className="w-full rounded-xl bg-[#E62429] py-2.5 text-xs font-bold text-white"
            >
              {t('common.retry')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white comic-halftone">
      {!isReaderRoute && <HeaderBar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/creator" element={<CreatorPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/comics/:slug" element={<ComicDetailPage />} />
        <Route path="/read/:slug" element={<ReaderPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!isReaderRoute && <BottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
}

