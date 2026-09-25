"use client";

import { useState } from "react";

function PhotoPlaceholder() {
  return (
    <div
      className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(145deg,var(--muted)_0%,var(--subtle)_100%)] text-muted-foreground"
      aria-hidden
    >
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="opacity-40">
        <path
          d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[11px] font-medium uppercase tracking-wide">No photos yet</span>
    </div>
  );
}

export function ListingListRowPhotos({
  thumbUrls,
  imageCount,
  title,
}: {
  thumbUrls: string[];
  imageCount: number;
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const mainUrl = thumbUrls[activeIndex] ?? thumbUrls[0] ?? null;
  const stripItems = thumbUrls
    .map((url, index) => ({ url, index }))
    .filter(({ index }) => index >= 1 && index <= 3);

  if (!mainUrl) {
    return (
      <div className="w-full sm:w-[30%] sm:max-w-[16rem] sm:shrink-0">
        <PhotoPlaceholder />
      </div>
    );
  }

  return (
    <div className="w-full sm:w-[30%] sm:max-w-[16rem] sm:shrink-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-muted liquid-glass-depth-2 shadow-[var(--depth-3-shadow)] ring-1 ring-[var(--glass-border)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mainUrl} alt={title} className="size-full object-cover transition duration-500 ease-out hover:scale-[1.02]" />
        {imageCount > 1 ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-foreground/75 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-background backdrop-blur-sm">
            {activeIndex + 1}/{imageCount}
          </span>
        ) : null}
      </div>
      {stripItems.length > 0 ? (
        <div className="mt-1.5 flex gap-1">
          {stripItems.map(({ url, index }) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative aspect-[5/3] min-w-0 flex-1 overflow-hidden rounded-[var(--radius-sm)] border bg-muted transition ${
                index === activeIndex ? "border-brand ring-1 ring-brand/40" : "border-border opacity-90 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
