"use client";

import { useCallback, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

type GalleryImage = {
  id: string;
  url: string;
  caption: string | null;
};

const SIDE_TILE_COUNT = 3;

export function ListingGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  const lightboxImage = images[lightboxIndex] ?? images[0];
  const active = images[activeIndex] ?? images[0];

  const showPrev = useCallback(() => {
    setLightboxIndex((i) => (i <= 0 ? images.length - 1 : i - 1));
  }, [images.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((i) => (i >= images.length - 1 ? 0 : i + 1));
  }, [images.length]);

  if (!active) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-[var(--radius-xl)] border border-border bg-muted text-muted-foreground">
        No photos yet
      </div>
    );
  }

  const sideIndices = Array.from({ length: SIDE_TILE_COUNT }, (_, i) => i + 1).filter(
    (i) => i < images.length,
  );
  const overflowCount = Math.max(0, images.length - (1 + SIDE_TILE_COUNT));
  const lastSideIndex = sideIndices[sideIndices.length - 1];

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-foreground">
            Photos{" "}
            <span className="font-normal text-muted-foreground">({images.length})</span>
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] sm:grid-rows-2">
          <button
            type="button"
            className="relative row-span-2 block w-full overflow-hidden rounded-[var(--radius-xl)] border border-border bg-muted text-left sm:min-h-[280px]"
            onClick={() => openLightbox(activeIndex)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={active.caption ?? title}
              className="aspect-[4/3] size-full object-cover sm:aspect-auto sm:min-h-[280px]"
              fetchPriority="high"
            />
            {images.length > 1 ? (
              <span className="absolute bottom-3 right-3 rounded-full bg-foreground/80 px-3 py-1 text-[12px] font-semibold tabular-nums text-background backdrop-blur-sm">
                {activeIndex + 1}/{images.length}
              </span>
            ) : null}
          </button>

          {sideIndices.length === 0 ? null : (
            <div className="grid grid-cols-2 gap-2 sm:col-start-2 sm:row-span-2 sm:grid-cols-1 sm:grid-rows-3">
              {sideIndices.map((index) => {
                const img = images[index]!;
                const isOverflowTile = overflowCount > 0 && index === lastSideIndex;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      if (isOverflowTile) {
                        openLightbox(1 + SIDE_TILE_COUNT);
                        return;
                      }
                      setActiveIndex(index);
                    }}
                    className={`relative overflow-hidden rounded-[var(--radius-lg)] border border-border bg-muted text-left ${
                      index === activeIndex && !isOverflowTile ? "ring-2 ring-brand" : ""
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.caption ?? ""} className="aspect-[4/3] w-full object-cover" />
                    {img.caption ? (
                      <span className="absolute bottom-0 left-0 right-0 bg-foreground/70 px-2 py-0.5 text-[10px] text-background">
                        {img.caption}
                      </span>
                    ) : null}
                    {isOverflowTile ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-foreground/55 text-lg font-semibold text-background">
                        +{overflowCount} photos
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {images.length > 1 ? (
          <ul className="flex gap-2 overflow-x-auto pb-1 sm:hidden">
            {images.map((img, index) => (
              <li key={img.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`block overflow-hidden rounded-[var(--radius-md)] border-2 transition ${
                    index === activeIndex ? "border-brand" : "border-transparent opacity-80"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="size-16 object-cover" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-[min(100vw-2rem,960px)] border-none bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Photo gallery</DialogTitle>
          <div className="relative overflow-hidden rounded-[var(--radius-lg)] bg-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage?.url}
              alt={lightboxImage?.caption ?? title}
              className="max-h-[85dvh] w-full object-contain"
            />
            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 px-3 py-2 text-sm font-semibold text-foreground"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 px-3 py-2 text-sm font-semibold text-foreground"
                >
                  Next
                </button>
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-3 py-1 text-[12px] font-medium text-foreground">
                  {lightboxIndex + 1} / {images.length}
                </span>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
