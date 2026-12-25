import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Play, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ErrorState } from '../components/Skeletons.jsx';
import { hapticImpact, hapticNotification } from '../lib/telegram.js';

function SectionTitle({ children }) {
  return <h2 className="text-[17px] font-semibold tracking-tight text-white">{children}</h2>;
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="text-[13px] text-[#8E8E93]">{label}</span>
      <span className="truncate text-right text-[13px] font-medium text-white">{value}</span>
    </div>
  );
}

export function ComicDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, showToast } = useApp();

  const [comic, setComic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);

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

  const goBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate('/');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-32 pt-1">
        <div className="aspect-[4/5] max-h-[560px] w-full animate-pulse rounded-[28px] bg-[#141414]" />
        <div className="h-24 animate-pulse rounded-2xl bg-[#141414]" />
      </div>
    );
  }

  if (error || !comic) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-32 pt-4">
        <ErrorState message={error || t('common.errorGeneric')} onRetry={loadComic} retryLabel={t('common.retry')} />
      </div>
    );
  }

  const startPage = comic.readingProgress?.currentPage || 1;
  const progressPct = comic.readingProgress?.percentage || 0;
  const hasProgress = progressPct > 0;
  const metaLine = [comic.category?.name, comic.genre, comic.releaseYear].filter(Boolean).join(' · ');

  return (
    <div className="mx-auto max-w-2xl space-y-7 px-4 pb-32 pt-1">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#141414]">
        <img src={comic.coverUrl} alt={comic.title} className="aspect-[4/5] max-h-[560px] w-full object-cover object-top" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black from-35% via-black/95 via-50% to-transparent to-75%" />

        <button
          type="button"
          onClick={goBack}
          aria-label={t('common.back')}
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-black/70"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-5 text-center">
          <h1 className="line-clamp-3 font-display text-[38px] uppercase leading-[0.92] tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
            {comic.title}
          </h1>
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/90">
            <span className="rounded-[3px] border border-white/70 px-1 py-px text-[9px] leading-none">
              {t('home.issueBadge')}
            </span>
            <span className="line-clamp-1">
              {comic.series} #{comic.issueNumber}
            </span>
          </div>
          {metaLine && <p className="mt-1 text-[12px] text-white/60">{metaLine}</p>}

          <div className="mt-4 grid w-full max-w-sm grid-cols-2 gap-2.5">
            <Link
              to={`/read/${comic.slug}?page=${startPage}`}
              onClick={() => hapticImpact('medium')}
              className="flex items-center justify-center gap-1.5 rounded-full bg-white py-2.5 text-sm font-semibold text-black transition active:scale-[0.97]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="truncate">{hasProgress ? t('common.continueReading') : t('common.readNow')}</span>
            </Link>
            <button
              type="button"
              onClick={toggleFavorite}
              aria-pressed={Boolean(comic.isFavorite)}
              className="flex items-center justify-center gap-1.5 rounded-full bg-white/15 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-[0.97]"
            >
              {comic.isFavorite ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{comic.isFavorite ? t('home.saved') : t('common.save')}</span>
            </button>
          </div>

          {hasProgress && (
            <div className="mt-3 flex w-full max-w-sm items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#E62429]" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="text-[11px] font-medium text-white/70">{progressPct}%</span>
            </div>
          )}
        </div>
      </section>

      {/* About */}
      {comic.description && (
        <section className="space-y-2">
          <SectionTitle>{t('common.about')}</SectionTitle>
          <p className={`text-[14px] leading-relaxed text-white/75 ${expanded ? '' : 'line-clamp-3'}`}>
            {comic.description}
          </p>
          {comic.description.length > 140 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[13px] font-semibold text-white"
            >
              {expanded ? t('common.showLess') : t('common.showMore')}
            </button>
          )}
        </section>
      )}

      {/* Details */}
      <section className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-white/[0.04]">
        <InfoRow label={t('common.series')} value={comic.series} />
        <InfoRow label={t('common.issue')} value={`#${comic.issueNumber}`} />
        <InfoRow label={t('common.year')} value={comic.releaseYear} />
        <InfoRow label={t('common.pages')} value={comic.pageCount} />
        <InfoRow label={t('common.author')} value={comic.author} />
        <InfoRow label={t('common.illustrator')} value={comic.illustrator} />
      </section>

      {/* Characters */}
      {comic.characters?.length > 0 && (
        <section className="space-y-2.5">
          <SectionTitle>{t('common.characters')}</SectionTitle>
          <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 pb-1">
            {comic.characters.map((ch) => (
              <Link
                key={ch.id}
                to={`/explore?character=${ch.slug}`}
                className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-1.5 text-center"
              >
                <div className="h-[68px] w-[68px] overflow-hidden rounded-full bg-[#1C1C1C] ring-1 ring-white/10 transition group-hover:ring-white/40">
                  {ch.imageUrl && <img src={ch.imageUrl} alt={ch.name} loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <p className="line-clamp-1 text-[11px] font-medium text-white/85">{ch.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Pages */}
      {comic.pages?.length > 0 && (
        <section className="space-y-2.5">
          <SectionTitle>
            {t('common.pages')} <span className="font-normal text-[#8E8E93]">{comic.pages.length}</span>
          </SectionTitle>
          <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 pb-1">
            {comic.pages.map((p) => (
              <Link
                key={p.id}
                to={`/read/${comic.slug}?page=${p.pageNumber}`}
                className="group relative w-[108px] shrink-0 snap-start overflow-hidden rounded-lg bg-[#141414] sm:w-[132px]"
              >
                <img
                  src={p.imageUrl}
                  alt={`${t('common.pages')} ${p.pageNumber}`}
                  loading="lazy"
                  className="aspect-[2/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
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
