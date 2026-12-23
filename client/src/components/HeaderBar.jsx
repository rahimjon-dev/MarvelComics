import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShieldAlert } from 'lucide-react';
import { LANGUAGE_LABELS } from '@shared/constants.js';
import { useApp } from '../context/AppContext.jsx';

export function HeaderBar() {
  const { user, language, t } = useApp();
  const navigate = useNavigate();
  const langMeta = LANGUAGE_LABELS[language] || LANGUAGE_LABELS.en;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090909]/90 pt-[var(--app-safe-top)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 items-center rounded bg-[#E62429] px-2.5 font-display text-xl tracking-wider text-white shadow-marvel">
            MARVEL
          </div>
          <div className="hidden sm:block">
            <span className="font-display text-lg tracking-wider text-white">COMICS</span>
            <p className="text-[10px] uppercase tracking-widest text-[#A1A1AA]">
              {t('common.subtitle')}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/explore')}
            aria-label="Search comics"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#141414] text-[#A1A1AA] transition hover:border-[#E62429]/50 hover:text-white"
          >
            <Search className="h-4 w-4" />
          </button>

          {user?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="flex items-center gap-1.5 rounded-full border border-[#E62429]/40 bg-[#E62429]/15 px-3 py-1.5 text-xs font-semibold text-[#E62429] transition hover:bg-[#E62429] hover:text-white"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#141414] px-2.5 py-1.5 text-xs font-medium text-white transition hover:border-white/25"
          >
            <span>{langMeta.flag}</span>
            <span className="uppercase text-[#A1A1AA]">{langMeta.code}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

