import React from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Home, Library, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { hapticImpact } from '../lib/telegram.js';

// Floating pill tab bar. The AI Creator stays reachable from Library.
export function BottomNav() {
  const { t } = useApp();

  const navItems = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/explore', label: t('nav.explore'), icon: Compass },
    { to: '/library', label: t('nav.library'), icon: Library },
    { to: '/profile', label: t('nav.profile'), icon: User },
  ];

  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+var(--app-safe-bottom))]">
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 rounded-full border border-white/10 bg-[#1A1A1A]/90 p-1.5 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => hapticImpact('light')}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-colors duration-200 ${
                  isActive ? 'bg-white/[0.14] text-white' : 'text-[#8E8E93] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                  <span className="max-w-[72px] truncate text-[10px] font-medium">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
