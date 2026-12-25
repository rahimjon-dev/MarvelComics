import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronRight,
  Heart,
  ShieldAlert,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { LANGUAGE_LABELS } from '@shared/constants.js';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { hapticNotification } from '../lib/telegram.js';

export function ProfilePage() {
  const { user, language, t, updateProfile, showToast } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ favoritesCount: 0, progressCount: 0, aiComicsCount: 0 });
  const [recentHistory, setRecentHistory] = useState([]);

  const loadMe = useCallback(async () => {
    try {
      const res = await api.get('/me');
      setStats(res.stats || { favoritesCount: 0, progressCount: 0, aiComicsCount: 0 });
      setRecentHistory(res.recentHistory || []);
      if (res.user?.displayName) setDisplayName(res.user.displayName);
    } catch {
      // Handled by context
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const handleLanguageChange = async (langCode) => {
    try {
      await updateProfile({ language: langCode });
      hapticNotification('success');
      showToast(t('profile.profileUpdated'), 'success');
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!displayName.trim() || displayName.trim().length < 2) return;
    setSaving(true);
    try {
      await updateProfile({ displayName: displayName.trim() });
      hapticNotification('success');
      showToast(t('profile.profileUpdated'), 'success');
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.displayName || user?.firstName || 'M')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pb-32 pt-1">
      <h1 className="text-[28px] font-bold tracking-tight text-white">{t('profile.title')}</h1>

      {/* Identity */}
      <div className="flex flex-col items-center text-center">
        {user?.photoUrl ? (
          <img
            src={user.photoUrl}
            alt={user.displayName}
            className="h-24 w-24 rounded-full object-cover ring-1 ring-white/10"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/10 text-[32px] font-semibold text-white">
            {initials || <UserIcon className="h-9 w-9" />}
          </div>
        )}
        <h2 className="mt-3 text-[22px] font-bold tracking-tight text-white">
          {user?.displayName || user?.firstName}
        </h2>
        {user?.username && <p className="text-[13px] text-[#8E8E93]">@{user.username}</p>}
        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-white/80">
          <Check className="h-3.5 w-3.5 text-[#30D158]" />
          <span>
            {user?.isDevBypass ? t('profile.devModeBadge') : t('profile.telegramConnected')}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 divide-x divide-white/[0.08] rounded-2xl bg-white/[0.04] py-4">
        {[
          { icon: Heart, value: stats.favoritesCount, label: t('profile.statsFavorites') },
          { icon: BookOpen, value: stats.progressCount, label: t('profile.statsRead') },
          { icon: Sparkles, value: stats.aiComicsCount, label: t('profile.statsAiComics') },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label} className="px-2 text-center">
            <p className="text-[22px] font-bold tabular-nums text-white">{value}</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#8E8E93]">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Display name */}
      <form onSubmit={handleSaveName} className="space-y-2">
        <label className="block px-1 text-[13px] text-[#8E8E93]">{t('profile.displayName')}</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            minLength={2}
            maxLength={50}
            required
            className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2.5 text-[15px] text-white outline-none placeholder:text-[#8E8E93] focus:bg-white/[0.14]"
          />
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-black transition active:scale-95 disabled:opacity-50"
          >
            {t('profile.saveProfile')}
          </button>
        </div>
      </form>

      {/* Language */}
      <div className="space-y-2">
        <p className="px-1 text-[13px] text-[#8E8E93]">{t('profile.language')}</p>
        <div className="overflow-hidden rounded-2xl bg-white/[0.04]">
          {Object.values(LANGUAGE_LABELS).map((langObj, i) => {
            const active = language === langObj.code;
            return (
              <button
                key={langObj.code}
                type="button"
                onClick={() => handleLanguageChange(langObj.code)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-white/[0.06] ${
                  i > 0 ? 'border-t border-white/[0.06]' : ''
                }`}
              >
                <span className="text-lg">{langObj.flag}</span>
                <span className="flex-1 text-[15px] text-white">{langObj.nativeName}</span>
                {active && <Check className="h-5 w-5 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Shortcuts */}
      <div className="overflow-hidden rounded-2xl bg-white/[0.04]">
        <Link
          to="/creator"
          className="flex items-center gap-3 px-4 py-3 transition active:bg-white/[0.06]"
        >
          <Sparkles className="h-5 w-5 text-white/80" />
          <span className="flex-1 text-[15px] text-white">{t('creator.title')}</span>
          <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
        </Link>
        {user?.role === 'ADMIN' && (
          <Link
            to="/admin"
            className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 transition active:bg-white/[0.06]"
          >
            <ShieldAlert className="h-5 w-5 text-white/80" />
            <span className="flex-1 text-[15px] text-white">{t('profile.adminPanel')}</span>
            <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
          </Link>
        )}
      </div>

      {/* Recent reading */}
      {recentHistory.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-semibold tracking-tight text-white">
            {t('profile.recentHistory')}
          </h2>
          <div className="space-y-2">
            {recentHistory.map((item) => (
              <Link
                key={item.id}
                to={`/read/${item.comic.slug}?page=${item.currentPage}`}
                className="flex items-center gap-3.5 rounded-2xl bg-white/[0.04] p-2.5 transition active:bg-white/[0.08]"
              >
                <img
                  src={item.comic.coverUrl}
                  alt={item.comic.title}
                  className="h-16 w-11 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-white">{item.comic.title}</p>
                  <p className="mt-0.5 text-[12px] text-[#8E8E93]">
                    {t('reader.pageOf', { current: item.currentPage, total: item.totalPages })} ·{' '}
                    {item.percentage}%
                  </p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#E62429]"
                      style={{ width: `${item.percentage || 0}%` }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
