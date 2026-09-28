"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

function PhotoPlaceholder() {
  return (
    <div
      className="flex h-full min-h-[12rem] w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(145deg,var(--muted)_0%,var(--subtle)_100%)] text-muted-foreground sm:min-h-[220px]"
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
  const slides = thumbUrls.filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);
  const mainUrl = slides[activeIndex] ?? slides[0] ?? null;
  const total = Math.max(imageCount, slides.length);

  if (!mainUrl) {
    return <PhotoPlaceholder />;
  }

  return (
    <div className="shtepit-list-row__photos relative h-full min-h-[12rem] w-full overflow-hidden sm:min-h-[220px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mainUrl}
        alt={title}
        className="absolute inset-0 size-full object-cover"
        loading="lazy"
      />
      {slides.length > 1 ? (
        <>
          <button
            type="button"
            className="absolute left-2 top-1/2 z-2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/35 text-white backdrop-blur-sm"
            aria-label="Previous photo"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={activeIndex <= 0}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            className="absolute right-2 top-1/2 z-2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/35 text-white backdrop-blur-sm"
            aria-label="Next photo"
            onClick={() => setActiveIndex((i) => Math.min(slides.length - 1, i + 1))}
            disabled={activeIndex >= slides.length - 1}
          >
            <ChevronRight className="size-4" />
          </button>
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
            {activeIndex + 1}/{total}
          </span>
          <div className="absolute bottom-2 left-2 flex gap-1" aria-hidden>
            {slides.map((url, index) => (
              <span
                key={url}
                className={cn(
                  "size-1.5 rounded-full bg-white/45",
                  index === activeIndex && "w-3 bg-white",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
