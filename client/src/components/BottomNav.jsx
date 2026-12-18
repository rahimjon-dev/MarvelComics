import React from 'react';
import { NavLink } from 'react-router-dom';
import { BookMarked, Compass, Home, Sparkles, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { hapticImpact } from '../lib/telegram.js';

export function BottomNav() {
  const { t } = useApp();

  const navItems = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/explore', label: t('nav.explore'), icon: Compass },
    { to: '/library', label: t('nav.library'), icon: BookMarked },
    { to: '/creator', label: t('nav.creator'), icon: Sparkles },
    { to: '/profile', label: t('nav.profile'), icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#090909]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-2xl grid-cols-5 px-1 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => hapticImpact('light')}
              className={({ isActive }) =>
                `group flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all ${
                  isActive
                    ? 'text-[#E62429]'
                    : 'text-[#A1A1AA] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-all ${
                      isActive ? 'bg-[#E62429]/15' : 'group-hover:bg-white/5'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  </div>
                  <span className="text-[10px] font-semibold tracking-wide truncate max-w-[68px]">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

