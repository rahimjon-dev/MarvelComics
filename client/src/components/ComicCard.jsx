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

  return (
    <Link
      to={`/comics/${comic.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C] transition-all duration-300 hover:-translate-y-1 hover:border-[#E62429]/60 hover:shadow-marvel ${
        compact ? 'w-[148px] shrink-0 sm:w-[168px]' : 'w-full'
      }`}
    >
      {/* Cover Art */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#141414]">
        <img
          src={comic.coverUrl}
          alt={comic.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-transparent to-black/30 opacity-85" />

        {/* Issue Badge */}
        <span className="absolute left-2.5 top-2.5 rounded-md bg-[#090909]/85 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white backdrop-blur-md border border-white/10">
          #{comic.issueNumber}
        </span>

        {/* Favorite Button */}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={handleFavClick}
            aria-label="Toggle favorite"
            className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              comic.isFavorite
                ? 'bg-[#E62429] text-white shadow-marvel'
                : 'bg-[#090909]/75 text-white/80 hover:bg-[#E62429] hover:text-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${comic.isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}

        {/* Reading Progress Bar */}
        {progressPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/15">
            <div
              className="h-full bg-[#E62429] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E62429] truncate">
            {comic.category?.name || comic.series}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-white group-hover:text-[#E62429] transition-colors">
            {comic.title}
          </h3>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
          <span>{comic.releaseYear}</span>
          <span className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" />
            {comic.pageCount}p
          </span>
        </div>
      </div>
    </Link>
  );
}

