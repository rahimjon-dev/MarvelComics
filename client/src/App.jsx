import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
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

function AppShell() {
  const { authLoading, authError, retryAuth, t } = useApp();
  const location = useLocation();
  const isReaderRoute = location.pathname.startsWith('/read/');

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
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090909] p-6 text-center">
        <div className="max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#141414] p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E62429]/15 text-[#E62429]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl tracking-wide text-white">
            Telegram Mini App Required
          </h1>
          <p className="text-xs leading-relaxed text-[#A1A1AA]">{authError}</p>
          <p className="text-[11px] text-[#A1A1AA]">
            Open this app from the Telegram bot using the <strong>Open Marvel Comics</strong> button.
          </p>
          <button
            type="button"
            onClick={retryAuth}
            className="w-full rounded-xl bg-[#E62429] py-2.5 text-xs font-bold text-white"
          >
            {t('common.retry')}
          </button>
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

