import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Flame,
  Heart,
  Play,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ComicCard } from '../components/ComicCard.jsx';
import {
  ErrorState,
  HeroSkeleton,
  HorizontalRowSkeleton,
} from '../components/Skeletons.jsx';
import { hapticNotification } from '../lib/telegram.js';

function SectionRow({ title, icon: Icon, comics, onToggleFavorite, seeAllTo }) {
  const { t } = useApp();
  if (!comics || comics.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-[#E62429]" />}
          <h2 className="font-display text-2xl tracking-wide text-white">{title}</h2>
        </div>
        {seeAllTo && (
          <Link
            to={seeAllTo}
            className="flex items-center gap-0.5 text-xs font-semibold text-[#A1A1AA] transition hover:text-[#E62429]"
          >
            <span>{t('common.seeAll')}</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
        {comics.map((comic) => (
          <ComicCard
            key={comic.id}
            comic={comic}
            compact
            onToggleFavorite={onToggleFavorite}
          />
        ))}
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
  const [searchTerm, setSearchTerm] = useState('');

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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const handleToggleFavorite = async (comic) => {
    try {
      if (comic.isFavorite) {
        await api.delete(`/favorites/${comic.id}`);
      } else {
        await api.post(`/favorites/${comic.id}`);
      }
      hapticNotification('success');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const heroComic = data?.featured?.[0] || data?.popular?.[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pb-28 pt-4">
      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('common.searchPlaceholder')}
          className="w-full rounded-2xl border border-white/10 bg-[#141414] py-3.5 pl-11 pr-24 text-sm text-white placeholder-[#A1A1AA] outline-none transition focus:border-[#E62429]"
        />
        <button
          type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-[#E62429] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#B8161B]"
        >
          {t('nav.explore')}
        </button>
      </form>

      {error && !loading && (
        <ErrorState message={error} onRetry={loadDashboard} retryLabel={t('common.retry')} />
      )}

      {/* Hero Showcase */}
      {loading ? (
        <HeroSkeleton />
      ) : heroComic ? (
        <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#141414] shadow-card">
          <div className="absolute inset-0">
            <img
              src={heroComic.coverUrl}
              alt={heroComic.title}
              className="h-full w-full object-cover opacity-40 blur-[2px] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090909] via-[#090909]/85 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-transparent to-[#090909]/40" />
          </div>

          <div className="relative grid items-center gap-6 p-6 sm:grid-cols-[1fr_200px] sm:p-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E62429]/40 bg-[#E62429]/15 px-3 py-1 text-[11px] font-bold tracking-widest text-[#E62429]">
                <Flame className="h-3.5 w-3.5" />
                <span>{t('home.heroBadge')}</span>
              </div>

              <h1 className="font-display text-4xl leading-none tracking-wide text-white sm:text-5xl">
                {heroComic.title}
              </h1>

              <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
                {heroComic.description}
              </p>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                <span className="rounded-md bg-white/10 px-2.5 py-1 font-semibold text-white">
                  {heroComic.series} #{heroComic.issueNumber}
                </span>
                <span>• {heroComic.releaseYear}</span>
                <span>• {heroComic.genre}</span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={`/read/${heroComic.slug}`}
                  className="animate-marvel-glow inline-flex items-center gap-2 rounded-xl bg-[#E62429] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#B8161B]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t('home.heroCta')}</span>
                </Link>

                <Link
                  to="/creator"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1C1C1C]/90 px-5 py-3 text-sm font-bold text-white transition hover:border-[#E62429]/60"
                >
                  <Sparkles className="h-4 w-4 text-[#E62429]" />
                  <span>{t('home.heroCreatorCta')}</span>
                </Link>
              </div>
            </div>

            <Link
              to={`/comics/${heroComic.slug}`}
              className="hidden sm:block overflow-hidden rounded-2xl border border-white/20 shadow-2xl transition hover:scale-[1.03]"
            >
              <img
                src={heroComic.coverUrl}
                alt={heroComic.title}
                className="aspect-[2/3] w-full object-cover"
              />
            </Link>
          </div>
        </section>
      ) : null}

      {/* Continue Reading */}
      {!loading && data?.continueReading?.length > 0 && (
        <SectionRow
          title={t('home.continueReading')}
          comics={data.continueReading}
          onToggleFavorite={handleToggleFavorite}
          seeAllTo="/library"
        />
      )}

      {/* Featured Comics */}
      {loading ? (
        <HorizontalRowSkeleton />
      ) : (
        <SectionRow
          title={t('home.featuredComics')}
          icon={Flame}
          comics={data?.featured}
          onToggleFavorite={handleToggleFavorite}
          seeAllTo="/explore?sort=popular"
        />
      )}

      {/* Trending Superheroes */}
      {!loading && data?.trendingCharacters?.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#E62429]" />
              <h2 className="font-display text-2xl tracking-wide text-white">
                {t('home.trendingHeroes')}
              </h2>
            </div>
            <Link
              to="/explore"
              className="flex items-center gap-0.5 text-xs font-semibold text-[#A1A1AA] hover:text-[#E62429]"
            >
              <span>{t('common.seeAll')}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {data.trendingCharacters.map((hero) => (
              <button
                key={hero.id}
                type="button"
                onClick={() => navigate(`/explore?character=${hero.slug}`)}
                className="group flex w-24 shrink-0 flex-col items-center gap-2 text-center"
              >
                <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-white/15 bg-[#1C1C1C] p-0.5 transition group-hover:border-[#E62429] group-hover:scale-105">
                  <img
                    src={hero.imageUrl}
                    alt={hero.name}
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold text-white line-clamp-1 group-hover:text-[#E62429]">
                    {hero.name}
                  </p>
                  <p className="text-[10px] text-[#A1A1AA] line-clamp-1">
                    {hero.alias}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Comics */}
      {loading ? (
        <HorizontalRowSkeleton />
      ) : (
        <SectionRow
          title={t('home.popularComics')}
          comics={data?.popular}
          onToggleFavorite={handleToggleFavorite}
          seeAllTo="/explore?sort=popular"
        />
      )}

      {/* Recently Added */}
      {!loading && (
        <SectionRow
          title={t('home.recentlyAdded')}
          comics={data?.recentlyAdded}
          onToggleFavorite={handleToggleFavorite}
          seeAllTo="/explore?sort=newest"
        />
      )}

      {/* Recommended */}
      {!loading && (
        <SectionRow
          title={t('home.recommendedComics')}
          comics={data?.recommended}
          onToggleFavorite={handleToggleFavorite}
          seeAllTo="/explore"
        />
      )}

      {/* My Favorites */}
      {!loading && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-[#E62429]" />
              <h2 className="font-display text-2xl tracking-wide text-white">
                {t('home.myFavorites')}
              </h2>
            </div>
            <Link
              to="/library"
              className="flex items-center gap-0.5 text-xs font-semibold text-[#A1A1AA] hover:text-[#E62429]"
            >
              <span>{t('common.seeAll')}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {data?.favorites?.length > 0 ? (
            <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
              {data.favorites.map((comic) => (
                <ComicCard
                  key={comic.id}
                  comic={comic}
                  compact
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#141414]/60 p-5 text-xs text-[#A1A1AA]">
              {t('home.emptyFavoritesHint')}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

