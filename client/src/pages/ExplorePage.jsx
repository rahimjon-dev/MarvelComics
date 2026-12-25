import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ComicCard } from '../components/ComicCard.jsx';
import { ComicCardSkeleton, EmptyState, ErrorState } from '../components/Skeletons.jsx';
import { hapticImpact, hapticNotification } from '../lib/telegram.js';

export function ExplorePage() {
  const { t, showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [character, setCharacter] = useState(searchParams.get('character') || 'all');
  const [year, setYear] = useState(searchParams.get('year') || 'all');
  const [series, setSeries] = useState(searchParams.get('series') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    categories: [],
    characters: [],
    years: [],
    series: [],
  });
  const [comics, setComics] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/filters')
      .then((res) => setFilterOptions(res))
      .catch(() => {});
  }, []);

  const fetchComics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (category !== 'all') params.set('category', category);
      if (character !== 'all') params.set('character', character);
      if (year !== 'all') params.set('year', year);
      if (series !== 'all') params.set('series', series);
      if (sort) params.set('sort', sort);

      const res = await api.get(`/comics?${params.toString()}`);
      setComics(res.comics || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [query, category, character, year, series, sort, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComics();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchComics]);

  // Keep URL query synchronized cleanly
  useEffect(() => {
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (category !== 'all') next.category = category;
    if (character !== 'all') next.character = character;
    if (year !== 'all') next.year = year;
    if (series !== 'all') next.series = series;
    if (sort !== 'popular') next.sort = sort;
    setSearchParams(next, { replace: true });
  }, [query, category, character, year, series, sort, setSearchParams]);

  const resetFilters = () => {
    hapticImpact('light');
    setQuery('');
    setCategory('all');
    setCharacter('all');
    setYear('all');
    setSeries('all');
    setSort('popular');
  };

  const handleToggleFavorite = async (comic) => {
    try {
      if (comic.isFavorite) {
        await api.delete(`/favorites/${comic.id}`);
      } else {
        await api.post(`/favorites/${comic.id}`);
      }
      hapticNotification('success');
      setComics((prev) =>
        prev.map((c) => (c.id === comic.id ? { ...c, isFavorite: !c.isFavorite } : c)),
      );
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const hasActiveFilters =
    query || category !== 'all' || character !== 'all' || year !== 'all' || series !== 'all';

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pb-32 pt-1">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">{t('explore.title')}</h1>
          <p className="text-[13px] text-[#8E8E93]">{t('explore.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-label={t('explore.filters')}
          aria-expanded={filtersOpen}
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
            filtersOpen ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {hasActiveFilters && !filtersOpen && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E62429]" />
          )}
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('common.searchPlaceholder')}
          className="w-full rounded-full bg-white/10 py-2.5 pl-10 pr-10 text-[15px] text-white placeholder-[#8E8E93] outline-none transition focus:bg-white/[0.14]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-0.5 text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 15 Category Horizontal Pills */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
            category === 'all' ? 'bg-white text-black' : 'bg-white/10 text-white/80 hover:bg-white/15'
          }`}
        >
          {t('explore.allCategories')}
        </button>
        {filterOptions.categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.slug)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
              category === cat.slug ? 'bg-white text-black' : 'bg-white/10 text-white/80 hover:bg-white/15'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Expandable Filters Panel */}
      {filtersOpen && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/[0.04] p-4">
          <div>
            <label className="mb-1.5 block text-[12px] text-[#8E8E93]">
              {t('explore.character')}
            </label>
            <select
              value={character}
              onChange={(e) => setCharacter(e.target.value)}
              className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/30"
            >
              <option value="all">{t('explore.allCharacters')}</option>
              {filterOptions.characters.map((ch) => (
                <option key={ch.id} value={ch.slug}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] text-[#8E8E93]">
              {t('explore.releaseYear')}
            </label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/30"
            >
              <option value="all">{t('explore.allYears')}</option>
              {filterOptions.years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] text-[#8E8E93]">
              {t('explore.series')}
            </label>
            <select
              value={series}
              onChange={(e) => setSeries(e.target.value)}
              className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/30"
            >
              <option value="all">{t('explore.allSeries')}</option>
              {filterOptions.series.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] text-[#8E8E93]">
              {t('explore.sortBy')}
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/30"
            >
              <option value="popular">{t('explore.sortPopular')}</option>
              <option value="newest">{t('explore.sortNewest')}</option>
              <option value="alphabetical">{t('explore.sortAlpha')}</option>
            </select>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-[12px] text-[#8E8E93]">
        <span>{t('explore.resultsCount', { count: total })}</span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t('explore.clearFilters')}</span>
          </button>
        )}
      </div>

      {/* Results Grid */}
      {error ? (
        <ErrorState message={error} onRetry={fetchComics} retryLabel={t('common.retry')} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {Array.from({ length: 10 }).map((_, idx) => (
            <ComicCardSkeleton key={idx} />
          ))}
        </div>
      ) : comics.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={t('explore.emptyTitle')}
          description={t('explore.emptyDesc')}
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-black"
            >
              {t('explore.clearFilters')}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {comics.map((comic) => (
            <ComicCard
              key={comic.id}
              comic={comic}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}

