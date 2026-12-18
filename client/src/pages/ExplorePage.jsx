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
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-wide text-white sm:text-4xl">
            {t('explore.title')}
          </h1>
          <p className="text-xs text-[#A1A1AA] sm:text-sm">{t('explore.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            filtersOpen || hasActiveFilters
              ? 'border-[#E62429] bg-[#E62429]/15 text-white'
              : 'border-white/10 bg-[#141414] text-[#A1A1AA] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>{t('explore.filters')}</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('common.searchPlaceholder')}
          className="w-full rounded-2xl border border-white/10 bg-[#141414] py-3 pl-11 pr-10 text-sm text-white placeholder-[#A1A1AA] outline-none focus:border-[#E62429]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A1A1AA] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 15 Category Horizontal Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
            category === 'all'
              ? 'bg-[#E62429] text-white shadow-marvel'
              : 'border border-white/10 bg-[#141414] text-[#A1A1AA] hover:text-white'
          }`}
        >
          {t('explore.allCategories')}
        </button>
        {filterOptions.categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.slug)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              category === cat.slug
                ? 'bg-[#E62429] text-white shadow-marvel'
                : 'border border-white/10 bg-[#141414] text-[#A1A1AA] hover:text-white'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Expandable Filters Panel */}
      {filtersOpen && (
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#141414] p-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              {t('explore.character')}
            </label>
            <select
              value={character}
              onChange={(e) => setCharacter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2 text-xs text-white outline-none focus:border-[#E62429]"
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
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              {t('explore.releaseYear')}
            </label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2 text-xs text-white outline-none focus:border-[#E62429]"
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
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              {t('explore.series')}
            </label>
            <select
              value={series}
              onChange={(e) => setSeries(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2 text-xs text-white outline-none focus:border-[#E62429]"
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
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              {t('explore.sortBy')}
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2 text-xs text-white outline-none focus:border-[#E62429]"
            >
              <option value="popular">{t('explore.sortPopular')}</option>
              <option value="newest">{t('explore.sortNewest')}</option>
              <option value="alphabetical">{t('explore.sortAlpha')}</option>
            </select>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
        <span>{t('explore.resultsCount', { count: total })}</span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-[#E62429] hover:underline"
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
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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
              className="rounded-xl bg-[#E62429] px-4 py-2 text-xs font-bold text-white"
            >
              {t('explore.clearFilters')}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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

