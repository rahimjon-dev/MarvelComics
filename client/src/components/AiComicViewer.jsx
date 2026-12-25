import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export function AiComicViewer({ comic, onClose }) {
  const { t } = useApp();
  const [activePageIndex, setActivePageIndex] = useState(0);

  if (!comic) return null;

  const pages = comic.pages || [];
  const activePage = pages[activePageIndex];
  const characters = Array.isArray(comic.characterDescriptions)
    ? comic.characterDescriptions
    : [];

  return (
    <div className="space-y-6 rounded-3xl border border-white/15 bg-[#141414] p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E62429]/15 px-3 py-1 text-[11px] font-bold text-[#E62429]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{comic.genre} • {comic.artStyle}</span>
          </div>
          <h2 className="font-display text-3xl tracking-wide text-white">{comic.title}</h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">{comic.storyline}</p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-[#1C1C1C] p-2 text-[#A1A1AA] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Fan Creation Disclaimer */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200/90">
        {comic.disclaimer || t('creator.disclaimerText')}
      </div>

      {/* Character Descriptions */}
      {characters.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
            <Users className="h-4 w-4 text-[#E62429]" />
            <span>{t('creator.charactersSection')}</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {characters.map((ch, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/10 bg-[#1C1C1C] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{ch.name}</span>
                  <span className="rounded bg-[#E62429]/20 px-2 py-0.5 text-[10px] font-bold text-[#E62429]">
                    {ch.role}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA]">{ch.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comic Page Panels Grid */}
      {activePage && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl tracking-wide text-white">
              {t('common.page')} {activePage.pageNumber} / {pages.length}
              {activePage.title ? ` — ${activePage.title}` : ''}
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                disabled={activePageIndex === 0}
                className="rounded-lg bg-[#1C1C1C] p-2 text-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActivePageIndex((i) => Math.min(pages.length - 1, i + 1))}
                disabled={activePageIndex >= pages.length - 1}
                className="rounded-lg bg-[#E62429] p-2 text-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className={`grid gap-3.5 rounded-2xl border-2 border-white/20 bg-[#090909] p-3.5 ${
              (activePage.panels?.length || 0) <= 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'
            }`}
          >
            {(activePage.panels || []).map((panel) => (
              <div
                key={panel.id || panel.panelNumber}
                className="relative flex flex-col overflow-hidden rounded-xl border-2 border-white/80 bg-[#18181B]"
              >
                {panel.imageUrl && (
                  <img
                    src={panel.imageUrl}
                    alt={panel.sceneDescription}
                    className="aspect-square w-full object-cover"
                  />
                )}

                {panel.narration && (
                  <div className="border-b border-black bg-[#FACC15] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-black">
                    {panel.narration}
                  </div>
                )}

                <div className="flex-1 space-y-2 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                    <span>{t('creator.panelLabel', { num: panel.panelNumber })}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    {panel.sceneDescription}
                  </p>
                  {panel.dialogue && (
                    <div className="rounded-2xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-black shadow">
                      {panel.dialogue}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
