import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function ComicCardSkeleton({ compact = false }) {
  return (
    <div
      className={`animate-pulse overflow-hidden rounded-2xl border border-white/5 bg-[#1C1C1C] ${
        compact ? 'w-[148px] shrink-0 sm:w-[168px]' : 'w-full'
      }`}
    >
      <div className="aspect-[2/3] w-full bg-[#242429]" />
      <div className="space-y-2 p-3">
        <div className="h-2.5 w-16 rounded bg-[#2A2A32]" />
        <div className="h-4 w-full rounded bg-[#2A2A32]" />
        <div className="h-3 w-2/3 rounded bg-[#2A2A32]" />
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="h-[360px] w-full animate-pulse rounded-3xl border border-white/10 bg-[#141414] sm:h-[420px]" />
  );
}

export function HorizontalRowSkeleton({ count = 5 }) {
  return (
    <div className="flex gap-3.5 overflow-hidden">
      {Array.from({ length: count }).map((_, idx) => (
        <ComicCardSkeleton key={idx} compact />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#141414]/60 px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1C1C1C] text-[#E62429]">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[#A1A1AA]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, retryLabel = 'Retry' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-950/20 px-6 py-10 text-center">
      <AlertTriangle className="h-9 w-9 text-[#E62429]" />
      <p className="mt-3 text-sm font-medium text-red-200">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#E62429] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#B8161B]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}

