import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, BookOpen } from 'lucide-react';
import { hapticImpact } from '../lib/telegram.js';

export function ComicCard({ comic, onToggleFavorite, compact = false }) {
  const progressPct = comic.readingProgress?.percentage || 0;

  const handleFavClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    hapticImpact('medium');
    onToggleFavorite?.(comic);
  };

  // Rows on Home: cover only, like a shelf.
  if (compact) {
    return (
      <Link
        to={`/comics/${comic.slug}`}
        aria-label={comic.title}
        title={comic.title}
        className="group relative block w-[108px] shrink-0 snap-start overflow-hidden rounded-lg bg-[#141414] sm:w-[132px]"
      >
        <img
          src={comic.coverUrl}
          alt={comic.title}
          loading="lazy"
          className="aspect-[2/3] w-full object-cover transition-transform duration-300 group-active:scale-[0.97] group-hover:scale-[1.03]"
        />
        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
            <div className="h-full bg-[#E62429]" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </Link>
    );
  }

  return (
    <Link to={`/comics/${comic.slug}`} className="group flex w-full flex-col gap-2">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#141414]">
        <img
          src={comic.coverUrl}
          alt={comic.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] group-active:scale-[0.98]"
        />

        {onToggleFavorite && (
          <button
            type="button"
            onClick={handleFavClick}
            aria-label="Toggle favorite"
            aria-pressed={Boolean(comic.isFavorite)}
            className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              comic.isFavorite ? 'bg-white text-black' : 'bg-black/55 text-white hover:bg-black/75'
            }`}
          >
            <Heart className={`h-4 w-4 ${comic.isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}

        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
            <div className="h-full bg-[#E62429]" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </div>

      <div className="px-0.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-white">{comic.title}</h3>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#8E8E93]">
          <span>#{comic.issueNumber}</span>
          <span>·</span>
          <span>{comic.releaseYear}</span>
          <span>·</span>
          <BookOpen className="h-3 w-3 shrink-0" />
          <span>{comic.pageCount}</span>
        </p>
      </div>
    </Link>
  );
}

