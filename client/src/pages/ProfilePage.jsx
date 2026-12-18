import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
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
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-4">
      <h1 className="font-display text-3xl tracking-wide text-white sm:text-4xl">
        {t('profile.title')}
      </h1>

      {/* Profile Identity Card */}
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-[#141414] p-6 sm:flex-row sm:items-center">
        {user?.photoUrl ? (
          <img
            src={user.photoUrl}
            alt={user.displayName}
            className="h-20 w-20 rounded-full border-2 border-[#E62429] object-cover shadow-marvel"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#E62429] bg-[#1C1C1C] font-display text-3xl text-white shadow-marvel">
            {initials || <UserIcon className="h-8 w-8" />}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-xl font-bold text-white">
            {user?.displayName || user?.firstName}
          </h2>
          {user?.username && (
            <p className="text-xs text-[#A1A1AA]">@{user.username}</p>
          )}
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/30 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <Check className="h-3 w-3" />
            <span>
              {user?.isDevBypass ? t('profile.devModeBadge') : t('profile.telegramConnected')}
            </span>
          </div>
        </div>

        {user?.role === 'ADMIN' && (
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-[#E62429] px-4 py-2.5 text-xs font-bold text-white shadow-marvel transition hover:bg-[#B8161B]"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>{t('profile.adminPanel')}</span>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-white/10 bg-[#1C1C1C] p-4 text-center">
          <Heart className="mx-auto h-5 w-5 text-[#E62429]" />
          <p className="mt-2 font-display text-2xl text-white">{stats.favoritesCount}</p>
          <p className="text-[11px] text-[#A1A1AA]">{t('profile.statsFavorites')}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#1C1C1C] p-4 text-center">
          <BookOpen className="mx-auto h-5 w-5 text-[#E62429]" />
          <p className="mt-2 font-display text-2xl text-white">{stats.progressCount}</p>
          <p className="text-[11px] text-[#A1A1AA]">{t('profile.statsRead')}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#1C1C1C] p-4 text-center">
          <Sparkles className="mx-auto h-5 w-5 text-[#E62429]" />
          <p className="mt-2 font-display text-2xl text-white">{stats.aiComicsCount}</p>
          <p className="text-[11px] text-[#A1A1AA]">{t('profile.statsAiComics')}</p>
        </div>
      </div>

      {/* Preferences: Display Name & Language Switcher */}
      <div className="space-y-5 rounded-3xl border border-white/10 bg-[#141414] p-5 sm:p-6">
        <form onSubmit={handleSaveName} className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
            {t('profile.displayName')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              minLength={2}
              maxLength={50}
              required
              className="flex-1 rounded-xl border border-white/10 bg-[#1C1C1C] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E62429]"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#E62429] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#B8161B] disabled:opacity-50"
            >
              {t('profile.saveProfile')}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
            {t('profile.language')}
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {Object.values(LANGUAGE_LABELS).map((langObj) => {
              const active = language === langObj.code;
              return (
                <button
                  key={langObj.code}
                  type="button"
                  onClick={() => handleLanguageChange(langObj.code)}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition ${
                    active
                      ? 'border-[#E62429] bg-[#E62429]/15 text-white shadow-marvel'
                      : 'border-white/10 bg-[#1C1C1C] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <span className="text-base">{langObj.flag}</span>
                  <span>{langObj.nativeName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Reading History */}
      {recentHistory.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-2xl tracking-wide text-white">
            {t('profile.recentHistory')}
          </h2>
          <div className="space-y-2.5">
            {recentHistory.map((item) => (
              <Link
                key={item.id}
                to={`/read/${item.comic.slug}?page=${item.currentPage}`}
                className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#1C1C1C] p-3 transition hover:border-[#E62429]/60"
              >
                <img
                  src={item.comic.coverUrl}
                  alt={item.comic.title}
                  className="h-16 w-12 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">{item.comic.title}</p>
                  <p className="text-xs text-[#A1A1AA]">
                    {t('reader.pageOf', { current: item.currentPage, total: item.totalPages })} •{' '}
                    {item.percentage}%
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

