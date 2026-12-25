import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, Heart, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ComicCard } from '../components/ComicCard.jsx';
import { ComicCardSkeleton, EmptyState, ErrorState } from '../components/Skeletons.jsx';
import { AiComicViewer } from '../components/AiComicViewer.jsx';
import { hapticNotification } from '../lib/telegram.js';

export function LibraryPage() {
  const { t, showToast } = useApp();
  const [tab, setTab] = useState('favorites'); // favorites | history | bookmarks | ai
  const [library, setLibrary] = useState({
    favorites: [],
    history: [],
    bookmarks: [],
    aiComics: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeAiComic, setActiveAiComic] = useState(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/library');
      setLibrary(res);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleToggleFavorite = async (comic) => {
    try {
      if (comic.isFavorite) {
        await api.delete(`/favorites/${comic.id}`);
      } else {
        await api.post(`/favorites/${comic.id}`);
      }
      hapticNotification('success');
      await loadLibrary();
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const handleDeleteAiComic = async (id) => {
    try {
      await api.delete(`/ai/comics/${id}`);
      if (activeAiComic?.id === id) setActiveAiComic(null);
      await loadLibrary();
      showToast('AI comic deleted', 'success');
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const tabs = [
    { id: 'favorites', label: t('library.tabFavorites'), count: library.favorites.length, icon: Heart },
    { id: 'history', label: t('library.tabHistory'), count: library.history.length, icon: Clock },
    { id: 'bookmarks', label: t('library.tabBookmarks'), count: library.bookmarks.length, icon: Bookmark },
    { id: 'ai', label: t('library.tabAiComics'), count: library.aiComics.length, icon: Sparkles },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-28 pt-4">
      <div>
        <h1 className="font-display text-3xl tracking-wide text-white sm:text-4xl">
          {t('library.title')}
        </h1>
        <p className="text-xs text-[#A1A1AA] sm:text-sm">{t('library.subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setActiveAiComic(null);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#E62429] text-white shadow-marvel'
                  : 'border border-white/10 bg-[#141414] text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              <span className="rounded-full bg-black/30 px-1.5 py-0.5 text-[10px]">
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadLibrary} retryLabel={t('common.retry')} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ComicCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          {tab === 'favorites' &&
            (library.favorites.length === 0 ? (
              <EmptyState
                icon={Heart}
                title={t('library.emptyFavoritesTitle')}
                description={t('library.emptyFavoritesDesc')}
                action={
                  <Link
                    to="/explore"
                    className="rounded-xl bg-[#E62429] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    {t('nav.explore')}
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {library.favorites.map((comic) => (
                  <ComicCard
                    key={comic.id}
                    comic={comic}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            ))}

          {tab === 'history' &&
            (library.history.length === 0 ? (
              <EmptyState
                icon={Clock}
                title={t('library.emptyHistoryTitle')}
                description={t('library.emptyHistoryDesc')}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {library.history.map((comic) => (
                  <Link
                    key={comic.id}
                    to={`/read/${comic.slug}?page=${comic.readingProgress?.currentPage || 1}`}
                    className="flex gap-4 rounded-2xl border border-white/10 bg-[#1C1C1C] p-3 transition hover:border-[#E62429]/60"
                  >
                    <img
                      src={comic.coverUrl}
                      alt={comic.title}
                      className="h-28 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-[#E62429]">
                          {comic.category?.name}
                        </p>
                        <h3 className="mt-0.5 line-clamp-1 text-sm font-bold text-white">
                          {comic.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#A1A1AA]">
                          {t('library.progressLabel', {
                            percent: comic.readingProgress?.percentage || 0,
                          })}
                        </p>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-[#E62429]"
                          style={{ width: `${comic.readingProgress?.percentage || 0}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ))}

          {tab === 'bookmarks' &&
            (library.bookmarks.length === 0 ? (
              <EmptyState
                icon={Bookmark}
                title={t('library.emptyBookmarksTitle')}
                description={t('library.emptyBookmarksDesc')}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {library.bookmarks.map((comic) => (
                  <Link
                    key={comic.id}
                    to={`/read/${comic.slug}?page=${comic.readingProgress?.bookmarkedPage || 1}`}
                    className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#1C1C1C] p-3 transition hover:border-[#E62429]/60"
                  >
                    <img
                      src={comic.coverUrl}
                      alt={comic.title}
                      className="h-24 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-white">{comic.title}</h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#E62429]/15 px-2.5 py-1 text-xs font-semibold text-[#E62429]">
                        <Bookmark className="h-3.5 w-3.5 fill-current" />
                        <span>
                          {t('library.bookmarkedPage', {
                            page: comic.readingProgress?.bookmarkedPage,
                          })}
                        </span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ))}

          {tab === 'ai' && (
            <div className="space-y-6">
              {activeAiComic && (
                <AiComicViewer
                  comic={activeAiComic}
                  onClose={() => setActiveAiComic(null)}
                />
              )}

              {library.aiComics.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title={t('library.emptyAiTitle')}
                  description={t('library.emptyAiDesc')}
                  action={
                    <Link
                      to="/creator"
                      className="rounded-xl bg-[#E62429] px-4 py-2.5 text-xs font-bold text-white"
                    >
                      {t('nav.creator')}
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {library.aiComics.map((ai) => (
                    <div
                      key={ai.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C]"
                    >
                      {ai.coverUrl && (
                        <img
                          src={ai.coverUrl}
                          alt={ai.title}
                          className="aspect-video w-full object-cover"
                        />
                      )}
                      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                        <div>
                          <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                            <Sparkles className="h-3 w-3" />
                            {t('creator.fanBadge')} · AI
                          </span>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#E62429]">
                            {ai.genre} • {ai.pageCount} {t('common.pages')}
                          </span>
                          <h3 className="mt-1 text-base font-bold text-white">{ai.title}</h3>
                          <p className="mt-1 line-clamp-2 text-xs text-[#A1A1AA]">{ai.storyline}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setActiveAiComic(ai)}
                            className="flex-1 rounded-xl bg-[#E62429] py-2 text-xs font-bold text-white hover:bg-[#B8161B]"
                          >
                            {t('common.readNow')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAiComic(ai.id)}
                            aria-label="Delete AI comic"
                            className="rounded-xl border border-white/10 bg-[#141414] p-2 text-[#A1A1AA] hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

