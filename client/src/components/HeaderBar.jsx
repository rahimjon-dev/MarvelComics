import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

// Minimal top bar: small wordmark on the left, search (and admin) on the right.
export function HeaderBar() {
  const { user } = useApp();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-b from-[#090909] via-[#090909]/90 to-transparent pt-[var(--app-safe-top)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" aria-label="Marvel Comics home" className="flex items-stretch overflow-hidden rounded-[3px] leading-none">
          <span className="bg-[#E62429] px-1.5 py-1 font-display text-[15px] tracking-wide text-white">MARVEL</span>
          <span className="bg-white px-1.5 py-1 font-display text-[15px] tracking-wide text-black">COMICS</span>
        </Link>

        <div className="flex items-center gap-2">
          {user?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              aria-label="Admin"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <ShieldAlert className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/explore')}
            aria-label="Search comics"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
