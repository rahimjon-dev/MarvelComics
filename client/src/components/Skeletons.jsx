import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function ComicCardSkeleton({ compact = false }) {
  if (compact) {
    return <div className="aspect-[2/3] w-[108px] shrink-0 animate-pulse rounded-lg bg-[#1C1C1C] sm:w-[132px]" />;
  }
  return (
    <div
      className="w-full animate-pulse overflow-hidden rounded-2xl border border-white/5 bg-[#1C1C1C]"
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
    <div className="aspect-[4/5] max-h-[560px] w-full animate-pulse rounded-[28px] bg-[#141414]" />
  );
}

export function HorizontalRowSkeleton({ count = 5 }) {
  return (
    <div className="flex gap-2 overflow-hidden">
      {Array.from({ length: count }).map((_, idx) => (
        <ComicCardSkeleton key={idx} compact />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white/80">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-[17px] font-semibold tracking-tight text-white">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-[#8E8E93]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, retryLabel = 'Retry' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white/[0.04] px-6 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-[#FF453A]" />
      <p className="mt-3 max-w-sm text-[13px] text-white/80">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-black transition active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}

