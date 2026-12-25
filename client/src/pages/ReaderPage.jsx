import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Columns,
  Maximize2,
  Minimize2,
  Rows,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { ErrorState } from '../components/Skeletons.jsx';
import { hapticImpact } from '../lib/telegram.js';

export function ReaderPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, showToast } = useApp();

  const [comic, setComic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [bookmarkedPage, setBookmarkedPage] = useState(null);
  const [readingMode, setReadingMode] = useState('horizontal'); // 'horizontal' | 'vertical'
  const [zoom, setZoom] = useState(100);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef(null);
  const touchStartX = useRef(null);


  const loadComic = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/comics/${slug}`);
      const c = res.comic;
      setComic(c);

      const queryPage = Number(searchParams.get('page') || 0);
      const initialPage =
        queryPage >= 1
          ? Math.min(queryPage, Math.max(1, c.pages.length))
          : c.readingProgress?.currentPage || 1;
      setCurrentPage(initialPage);
      setBookmarkedPage(c.readingProgress?.bookmarkedPage ?? null);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [slug, searchParams, t]);

  useEffect(() => {
    loadComic();
  }, [loadComic]);

  // Persist reading progress whenever currentPage changes
  useEffect(() => {
    if (!comic || !comic.pages?.length) return;
    const timer = setTimeout(() => {
      api
        .put(`/reading-progress/${comic.id}`, {
          currentPage,
          totalPages: comic.pages.length,
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [comic, currentPage]);

  const totalPages = comic?.pages?.length || 0;

  const goToPage = useCallback(
    (nextPage) => {
      if (!totalPages) return;
      const clamped = Math.max(1, Math.min(totalPages, nextPage));
      if (clamped !== currentPage) {
        hapticImpact('light');
        setCurrentPage(clamped);
      }
    },
    [totalPages, currentPage],
  );

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') goToPage(currentPage + 1);
      if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, goToPage]);

  const toggleBookmark = async () => {
    if (!comic) return;
    hapticImpact('medium');
    const nextBookmark = bookmarkedPage === currentPage ? null : currentPage;
    try {
      await api.put(`/reading-progress/${comic.id}`, {
        currentPage,
        totalPages,
        bookmarkedPage: nextBookmark,
      });
      setBookmarkedPage(nextBookmark);
      showToast(
        nextBookmark
          ? t('reader.bookmarkAdded', { page: nextBookmark })
          : t('reader.bookmarkRemoved'),
        'success',
      );
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        containerRef.current?.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (readingMode !== 'horizontal' || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 55) {
      if (dx < 0) goToPage(currentPage + 1);
      else goToPage(currentPage - 1);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090909] text-[13px] text-[#8E8E93]">
        {t('common.loading')}
      </div>
    );
  }

  if (error || !comic) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-[calc(1.5rem+var(--app-safe-top))]">
        <ErrorState message={error || t('common.errorGeneric')} onRetry={loadComic} retryLabel={t('common.retry')} />
      </div>
    );
  }

  const activePageObj = comic.pages.find((p) => p.pageNumber === currentPage) || comic.pages[0];
  const isCurrentBookmarked = bookmarkedPage === currentPage;

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-screen flex-col bg-black text-white select-none"
    >
      {/* Top Reader Chrome */}
      {chromeVisible && (
        <header className="fixed left-0 right-0 top-0 z-40 bg-gradient-to-b from-black/90 via-black/60 to-transparent pt-[var(--app-safe-top)]">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 pb-6 pt-2.5">
            <button
              type="button"
              onClick={() => navigate(`/comics/${comic.slug}`)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-xl transition active:scale-95"
            >
              <ArrowLeft className="h-[18px] w-[18px]" />
              <span className="sr-only">{t('common.back')}</span>
            </button>

            <div className="min-w-0 flex-1 text-center">
              <h1 className="truncate text-[15px] font-semibold text-white">
                {comic.title}
              </h1>
              <p className="text-[12px] text-[#8E8E93]">
                {t('reader.pageOf', { current: currentPage, total: totalPages })}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setReadingMode((m) => (m === 'horizontal' ? 'vertical' : 'horizontal'))
                }
                title={
                  readingMode === 'horizontal'
                    ? t('reader.modeVertical')
                    : t('reader.modeHorizontal')
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-xl transition active:scale-95"
              >
                {readingMode === 'horizontal' ? (
                  <Rows className="h-4 w-4" />
                ) : (
                  <Columns className="h-4 w-4" />
                )}
                <span className="sr-only">
                  {readingMode === 'horizontal'
                    ? t('reader.modeHorizontal')
                    : t('reader.modeVertical')}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleBookmark}
                className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-xl transition active:scale-95 ${
                  isCurrentBookmarked
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="hidden h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-xl sm:flex"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Reading Canvas */}
      <main
        onClick={() => setChromeVisible((v) => !v)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex flex-1 flex-col items-center justify-center px-2 pb-[calc(8rem+var(--app-safe-bottom))] pt-[calc(4.5rem+var(--app-safe-top))]"
      >
        {readingMode === 'horizontal' ? (
          <div className="relative flex w-full max-w-4xl items-center justify-center">
            {activePageObj && (
              <div
                className="overflow-auto transition-all duration-300"
                style={{ width: `${zoom}%`, maxWidth: '100%' }}
              >
                <img
                  key={activePageObj.id}
                  src={activePageObj.imageUrl}
                  alt={`Page ${activePageObj.pageNumber}`}
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
                  className="mx-auto max-h-[82vh] w-auto rounded-lg shadow-2xl transition-transform duration-200"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="flex w-full max-w-3xl flex-col items-center gap-2">
            {comic.pages.map((page) => (
              <div
                key={page.id}
                onMouseEnter={() => setCurrentPage(page.pageNumber)}
                className="w-full overflow-hidden rounded-lg bg-[#111]"
              >
                <img
                  src={page.imageUrl}
                  alt={`Page ${page.pageNumber}`}
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
                  className="mx-auto w-full object-contain transition-transform duration-200"
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Bottom Reader Controls */}
      {chromeVisible && (
        <footer className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 px-4 pb-[calc(0.75rem+var(--app-safe-bottom))]">
          <div className="pointer-events-auto mx-auto max-w-2xl space-y-3 rounded-[24px] border border-white/10 bg-[#1A1A1A]/90 p-3 backdrop-blur-xl">
            {/* Scrubber Slider */}
            <div className="flex items-center gap-3">
              <span className="w-8 text-right text-[12px] font-medium tabular-nums text-[#8E8E93]">
                {currentPage}
              </span>
              <input
                type="range"
                min={1}
                max={Math.max(1, totalPages)}
                value={currentPage}
                onChange={(e) => goToPage(Number(e.target.value))}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-8 text-[12px] font-medium tabular-nums text-[#8E8E93]">{totalPages}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(100, z - 25))}
                  disabled={zoom <= 100}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition active:scale-95 disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-11 text-center text-[12px] font-medium tabular-nums text-[#8E8E93]">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(175, z + 25))}
                  disabled={zoom >= 175}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition active:scale-95 disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>

              {readingMode === 'horizontal' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3.5 text-[13px] font-semibold text-white transition active:scale-95 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>{t('reader.previousPage')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-3.5 text-[13px] font-semibold text-black transition active:scale-95 disabled:opacity-40"
                  >
                    <span>{t('reader.nextPage')}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

