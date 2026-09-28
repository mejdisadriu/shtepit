"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const SWIPE_THRESHOLD_PX = 42;

export function ListingCardPhotoCarousel({
  urls,
  imageCount,
  title,
  className,
}: {
  urls: string[];
  imageCount: number;
  title: string;
  className?: string;
}) {
  const slides = urls.filter(Boolean);
  const total = Math.max(imageCount, slides.length, 1);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const clampedIndex = slides.length > 0 ? Math.min(index, slides.length - 1) : 0;

  const go = useCallback(
    (delta: number) => {
      if (slides.length <= 1) return;
      setIndex((current) => {
        const next = current + delta;
        return Math.max(0, Math.min(slides.length - 1, next));
      });
    },
    [slides.length],
  );

  if (slides.length === 0) return null;

  return (
    <div
      className={cn("listing-card-carousel", className)}
      data-photo-carousel
      onClick={(event) => {
        if (didSwipe.current) {
          event.preventDefault();
          event.stopPropagation();
          didSwipe.current = false;
        }
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
        didSwipe.current = false;
      }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        const endX = event.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (start == null || endX == null) return;
        const dx = endX - start;
        if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
        didSwipe.current = true;
        go(dx < 0 ? 1 : -1);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "touch") return;
        pointerStartX.current = event.clientX;
        didSwipe.current = false;
      }}
      onPointerUp={(event) => {
        if (event.pointerType === "touch") return;
        const start = pointerStartX.current;
        pointerStartX.current = null;
        if (start == null) return;
        const dx = event.clientX - start;
        if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
        didSwipe.current = true;
        go(dx < 0 ? 1 : -1);
      }}
    >
      <div
        className="listing-card-carousel__track"
        style={{ transform: `translateX(-${clampedIndex * 100}%)` }}
      >
        {slides.map((url) => (
          <div key={url} className="listing-card-carousel__slide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="listing-card-carousel__img" loading="lazy" decoding="async" />
          </div>
        ))}
      </div>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            className="listing-card-carousel__nav listing-card-carousel__nav--prev"
            aria-label="Previous photo"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(-1);
            }}
            disabled={clampedIndex <= 0}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className="listing-card-carousel__nav listing-card-carousel__nav--next"
            aria-label="Next photo"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(1);
            }}
            disabled={clampedIndex >= slides.length - 1}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <div className="listing-card-carousel__dots" aria-hidden>
            {slides.map((url, dotIndex) => (
              <span
                key={url}
                className={cn(
                  "listing-card-carousel__dot",
                  dotIndex === clampedIndex && "is-active",
                )}
              />
            ))}
          </div>
          <span className="listing-card-carousel__count tabular-nums">
            {clampedIndex + 1}/{total}
          </span>
        </>
      ) : null}
      <span className="sr-only">{title}</span>
    </div>
  );
}
