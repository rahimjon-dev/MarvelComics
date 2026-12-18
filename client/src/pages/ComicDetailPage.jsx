import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Heart,
  Layers,
  PenTool,
  Play,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ErrorState } from '../components/Skeletons.jsx';
import { bindTelegramBackButton, hapticImpact, hapticNotification } from '../lib/telegram.js';

export function ComicDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, showToast } = useApp();

  const [comic, setComic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    return bindTelegramBackButton(() => navigate(-1));
  }, [navigate]);

  const loadComic = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/comics/${slug}`);
      setComic(res.comic);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [slug, t]);

  useEffect(() => {
    loadComic();
  }, [loadComic]);

  const toggleFavorite = async () => {
    if (!comic) return;
    try {
      hapticImpact('medium');
      if (comic.isFavorite) {
        await api.delete(`/favorites/${comic.id}`);
        setComic((prev) => ({ ...prev, isFavorite: false }));
      } else {
        await api.post(`/favorites/${comic.id}`);
        setComic((prev) => ({ ...prev, isFavorite: true }));
      }
      hapticNotification('success');
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-4">
        <div className="h-72 animate-pulse rounded-3xl bg-[#141414]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#141414]" />
      </div>
    );
  }

  if (error || !comic) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-28 pt-6">
        <ErrorState
          message={error || t('common.errorGeneric')}
          onRetry={loadComic}
          retryLabel={t('common.retry')}
        />
      </div>
    );
  }

  const startPage = comic.readingProgress?.currentPage || 1;
  const hasProgress = (comic.readingProgress?.percentage || 0) > 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-3.5 py-2 text-xs font-semibold text-[#A1A1AA] transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t('common.back')}</span>
      </button>

      {/* Main Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141414] p-5 sm:p-8">
        <div className="absolute inset-0 opacity-20">
          <img src={comic.coverUrl} alt="" className="h-full w-full object-cover blur-2xl" />
        </div>

        <div className="relative grid gap-6 sm:grid-cols-[220px_1fr]">
          <div className="mx-auto w-48 overflow-hidden rounded-2xl border border-white/15 shadow-2xl sm:w-full">
            <img
              src={comic.coverUrl}
              alt={comic.title}
              className="aspect-[2/3] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#E62429] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {comic.category?.name}
                </span>
                <span className="rounded-md border border-white/15 bg-[#1C1C1C] px-2.5 py-1 text-[11px] font-semibold text-white">
                  {t('common.issue')} #{comic.issueNumber}
                </span>
                <span className="rounded-md border border-white/10 bg-[#1C1C1C] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
                  {comic.genre}
                </span>
              </div>

              <h1 className="font-display text-3xl leading-tight tracking-wide text-white sm:text-4xl">
                {comic.title}
              </h1>

              <p className="text-sm leading-relaxed text-[#A1A1AA]">{comic.description}</p>

              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs text-[#A1A1AA] sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C]/80 px-3 py-2">
                  <Calendar className="h-3.5 w-3.5 text-[#E62429]" />
                  <span>{comic.releaseYear}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C]/80 px-3 py-2">
                  <Layers className="h-3.5 w-3.5 text-[#E62429]" />
                  <span>{comic.series}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C]/80 px-3 py-2">
                  <BookOpen className="h-3.5 w-3.5 text-[#E62429]" />
                  <span>
                    {comic.pageCount} {t('common.pages')}
                  </span>
                </div>
                {comic.author && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C]/80 px-3 py-2">
                    <UserCheck className="h-3.5 w-3.5 text-[#E62429]" />
                    <span className="truncate">{comic.author}</span>
                  </div>
                )}
                {comic.illustrator && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C]/80 px-3 py-2">
                    <PenTool className="h-3.5 w-3.5 text-[#E62429]" />
                    <span className="truncate">{comic.illustrator}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`/read/${comic.slug}?page=${startPage}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E62429] px-5 py-3 text-sm font-bold text-white shadow-marvel transition hover:bg-[#B8161B]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {hasProgress
                    ? `${t('common.continueReading')} (${comic.readingProgress.percentage}%)`
                    : t('common.readNow')}
                </span>
              </Link>

              <button
                type="button"
                onClick={toggleFavorite}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                  comic.isFavorite
                    ? 'border-[#E62429] bg-[#E62429]/15 text-[#E62429]'
                    : 'border-white/15 bg-[#1C1C1C] text-white hover:border-[#E62429]'
                }`}
              >
                <Heart className={`h-4 w-4 ${comic.isFavorite ? 'fill-current' : ''}`} />
                <span>
                  {comic.isFavorite ? t('common.removeFromFavorites') : t('common.addToFavorites')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Characters */}
      {comic.characters?.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl tracking-wide text-white">
            {t('common.characters')}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {comic.characters.map((ch) => (
              <Link
                key={ch.id}
                to={`/explore?character=${ch.slug}`}
                className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#1C1C1C] px-3 py-2 transition hover:border-[#E62429]/60"
              >
                {ch.imageUrl && (
                  <img
                    src={ch.imageUrl}
                    alt={ch.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                )}
                <div>
                  <p className="text-xs font-bold text-white">{ch.name}</p>
                  {ch.alias && <p className="text-[10px] text-[#A1A1AA]">{ch.alias}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Page Previews */}
      {comic.pages?.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl tracking-wide text-white">
            {t('common.pages')} ({comic.pages.length})
          </h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {comic.pages.map((p) => (
              <Link
                key={p.id}
                to={`/read/${comic.slug}?page=${p.pageNumber}`}
                className="group relative w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1C1C1C] transition hover:border-[#E62429]"
              >
                <img
                  src={p.imageUrl}
                  alt={`Page ${p.pageNumber}`}
                  className="aspect-[2/3] w-full object-cover transition group-hover:scale-105"
                />
                <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {p.pageNumber}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

