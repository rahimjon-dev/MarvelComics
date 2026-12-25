import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronRight, Clock, Heart, Sparkles, Trash2 } from 'lucide-react';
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
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-32 pt-1">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-white">
          {t('library.title')}
        </h1>
        <p className="mt-0.5 text-[13px] text-[#8E8E93]">{t('library.subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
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
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 ${
                active
                  ? 'bg-white text-black'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-black/10' : 'bg-white/10'}`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadLibrary} retryLabel={t('common.retry')} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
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
                    className="inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black"
                  >
                    {t('nav.explore')}
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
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
              <div className="space-y-2">
                {library.history.map((comic) => (
                  <Link
                    key={comic.id}
                    to={`/read/${comic.slug}?page=${comic.readingProgress?.currentPage || 1}`}
                    className="flex gap-3.5 rounded-2xl bg-white/[0.04] p-2.5 transition active:bg-white/[0.08]"
                  >
                    <img
                      src={comic.coverUrl}
                      alt={comic.title}
                      className="h-24 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                      <div>
                        <p className="text-[11px] font-medium text-[#8E8E93]">
                          {comic.category?.name}
                        </p>
                        <h3 className="mt-0.5 line-clamp-1 text-[15px] font-semibold text-white">
                          {comic.title}
                        </h3>
                        <p className="mt-1 text-[12px] text-[#8E8E93]">
                          {t('library.progressLabel', {
                            percent: comic.readingProgress?.percentage || 0,
                          })}
                        </p>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#E62429]"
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
              <div className="space-y-2">
                {library.bookmarks.map((comic) => (
                  <Link
                    key={comic.id}
                    to={`/read/${comic.slug}?page=${comic.readingProgress?.bookmarkedPage || 1}`}
                    className="flex items-center gap-3.5 rounded-2xl bg-white/[0.04] p-2.5 transition active:bg-white/[0.08]"
                  >
                    <img
                      src={comic.coverUrl}
                      alt={comic.title}
                      className="h-20 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[15px] font-semibold text-white">{comic.title}</h3>
                      <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/80">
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
            <div className="space-y-4">
              {library.aiComics.length > 0 && (
                <Link
                  to="/creator"
                  className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3 transition active:bg-white/[0.08]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                    <Sparkles className="h-5 w-5 text-white" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-white">{t('creator.title')}</span>
                    <span className="block truncate text-[12px] text-[#8E8E93]">{t('creator.subtitle')}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#8E8E93]" />
                </Link>
              )}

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
                      className="inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black"
                    >
                      {t('nav.creator')}
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {library.aiComics.map((ai) => (
                    <div
                      key={ai.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white/[0.04]"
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
                          <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                            <Sparkles className="h-3 w-3" />
                            {t('creator.fanBadge')} · AI
                          </span>
                          <span className="block text-[11px] font-medium text-[#8E8E93]">
                            {ai.genre} • {ai.pageCount} {t('common.pages')}
                          </span>
                          <h3 className="mt-0.5 text-[17px] font-semibold tracking-tight text-white">{ai.title}</h3>
                          <p className="mt-1 line-clamp-2 text-[13px] text-[#8E8E93]">{ai.storyline}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setActiveAiComic(ai)}
                            className="flex-1 rounded-full bg-white py-2.5 text-[13px] font-semibold text-black transition active:scale-[0.98]"
                          >
                            {t('common.readNow')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAiComic(ai.id)}
                            aria-label="Delete AI comic"
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 hover:text-[#FF453A]"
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

