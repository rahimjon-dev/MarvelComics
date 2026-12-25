import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ComicCard } from '../components/ComicCard.jsx';
import {
  ErrorState,
  HeroSkeleton,
  HorizontalRowSkeleton,
} from '../components/Skeletons.jsx';
import { hapticImpact, hapticNotification } from '../lib/telegram.js';

function SectionHeader({ title, to }) {
  const { t } = useApp();
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[17px] font-semibold tracking-tight text-white">{title}</h2>
      {to && (
        <Link
          to={to}
          aria-label={`${t('common.seeAll')}: ${title}`}
          className="-mr-1 flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <ChevronRight className="h-5 w-5" />
        </Link>
      )}
    </div>
  );
}

function ShelfRow({ children }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 pb-1">
      {children}
    </div>
  );
}

function SectionRow({ title, comics, seeAllTo }) {
  if (!comics || comics.length === 0) return null;
  return (
    <section className="space-y-2.5">
      <SectionHeader title={title} to={seeAllTo} />
      <ShelfRow>
        {comics.map((comic) => (
          <ComicCard key={comic.id} comic={comic} compact />
        ))}
      </ShelfRow>
    </section>
  );
}

function HeroCard({ comic, onToggleFavorite }) {
  const { t } = useApp();
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[#141414]">
      <Link to={`/comics/${comic.slug}`} aria-label={comic.title} className="block">
        <img
          src={comic.coverUrl}
          alt={comic.title}
          className="aspect-[4/5] max-h-[560px] w-full object-cover object-top"
        />
      </Link>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black from-35% via-black/95 via-50% to-transparent to-75%" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-5 text-center">
        <h1 className="line-clamp-2 font-display text-[38px] uppercase leading-[0.92] tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
          {comic.title}
        </h1>
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/90">
          <span className="rounded-[3px] border border-white/70 px-1 py-px text-[9px] leading-none">
            {t('home.issueBadge')}
          </span>
          <span className="line-clamp-1">
            {comic.series} ({comic.releaseYear}) #{comic.issueNumber}
          </span>
        </div>
        {comic.description && (
          <p className="mt-1 line-clamp-1 max-w-[320px] text-[12px] text-white/65">{comic.description}</p>
        )}

        <div className="pointer-events-auto mt-4 grid w-full max-w-sm grid-cols-2 gap-2.5">
          <Link
            to={`/read/${comic.slug}`}
            onClick={() => hapticImpact('medium')}
            className="flex items-center justify-center rounded-full bg-white py-2.5 text-sm font-semibold text-black transition active:scale-[0.97]"
          >
            {t('common.readNow')}
          </Link>
          <button
            type="button"
            onClick={() => onToggleFavorite(comic)}
            aria-pressed={Boolean(comic.isFavorite)}
            className="flex items-center justify-center gap-1.5 rounded-full bg-white/15 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-[0.97]"
          >
            {comic.isFavorite ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{comic.isFavorite ? t('home.saved') : t('common.save')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { t, showToast } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Updates the comic everywhere on the page without a full reload.
  const handleToggleFavorite = async (comic) => {
    const next = !comic.isFavorite;
    try {
      if (next) {
        await api.post(`/favorites/${comic.id}`);
      } else {
        await api.delete(`/favorites/${comic.id}`);
      }
      hapticNotification('success');
      setData((prev) => {
        if (!prev) return prev;
        const patch = (list) =>
          Array.isArray(list) ? list.map((c) => (c.id === comic.id ? { ...c, isFavorite: next } : c)) : list;
        const updated = Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, patch(v)]));
        updated.favorites = next
          ? [{ ...comic, isFavorite: true }, ...(prev.favorites || []).filter((c) => c.id !== comic.id)]
          : (prev.favorites || []).filter((c) => c.id !== comic.id);
        return updated;
      });
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const heroComic = data?.featured?.[0] || data?.popular?.[0];

  return (
    <div className="mx-auto max-w-2xl space-y-7 px-4 pb-32 pt-1">
      {error && !loading && (
        <ErrorState message={error} onRetry={loadDashboard} retryLabel={t('common.retry')} />
      )}

      {loading ? <HeroSkeleton /> : heroComic ? <HeroCard comic={heroComic} onToggleFavorite={handleToggleFavorite} /> : null}

      {!loading && (
        <SectionRow title={t('home.continueReading')} comics={data?.continueReading} seeAllTo="/library" />
      )}

      {loading ? (
        <HorizontalRowSkeleton />
      ) : (
        <SectionRow
          title={t('home.featuredComics')}
          comics={data?.featured?.slice(1)}
          seeAllTo="/explore?sort=popular"
        />
      )}

      {!loading && data?.trendingCharacters?.length > 0 && (
        <section className="space-y-2.5">
          <SectionHeader title={t('home.trendingHeroes')} to="/explore" />
          <ShelfRow>
            {data.trendingCharacters.map((hero) => (
              <button
                key={hero.id}
                type="button"
                onClick={() => navigate(`/explore?character=${hero.slug}`)}
                className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-1.5 text-center"
              >
                <div className="h-[68px] w-[68px] overflow-hidden rounded-full bg-[#1C1C1C] ring-1 ring-white/10 transition group-hover:ring-white/40">
                  <img src={hero.imageUrl} alt={hero.name} loading="lazy" className="h-full w-full object-cover" />
                </div>
                <p className="line-clamp-1 text-[11px] font-medium text-white/85">{hero.name}</p>
              </button>
            ))}
          </ShelfRow>
        </section>
      )}

      {loading ? (
        <HorizontalRowSkeleton />
      ) : (
        <SectionRow title={t('home.popularComics')} comics={data?.popular} seeAllTo="/explore?sort=popular" />
      )}

      {!loading && (
        <SectionRow title={t('home.recentlyAdded')} comics={data?.recentlyAdded} seeAllTo="/explore?sort=newest" />
      )}

      {!loading && (
        <SectionRow title={t('home.recommendedComics')} comics={data?.recommended} seeAllTo="/explore" />
      )}

      {!loading && (
        <section className="space-y-2.5">
          <SectionHeader title={t('home.myFavorites')} to="/library" />
          {data?.favorites?.length > 0 ? (
            <ShelfRow>
              {data.favorites.map((comic) => (
                <ComicCard key={comic.id} comic={comic} compact />
              ))}
            </ShelfRow>
          ) : (
            <p className="rounded-2xl bg-white/[0.04] px-4 py-3.5 text-xs text-[#8E8E93]">
              {t('home.emptyFavoritesHint')}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
