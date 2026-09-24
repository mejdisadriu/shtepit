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

export function ListingGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const active = images[activeIndex] ?? images[0];

  const showPrev = useCallback(() => {
    setActiveIndex((i) => (i <= 0 ? images.length - 1 : i - 1));
  }, [images.length]);

  const showNext = useCallback(() => {
    setActiveIndex((i) => (i >= images.length - 1 ? 0 : i + 1));
  }, [images.length]);

  if (!active) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-[var(--radius-xl)] border border-border bg-muted text-muted-foreground">
        No photos yet
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        <button
          type="button"
          className="relative block w-full overflow-hidden rounded-[var(--radius-xl)] border border-border bg-muted text-left"
          onClick={() => setLightboxOpen(true)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.url}
            alt={active.caption ?? title}
            className="aspect-[16/10] w-full object-cover"
            fetchPriority="high"
          />
          {images.length > 1 ? (
            <span className="absolute bottom-3 right-3 rounded-full bg-foreground/75 px-3 py-1 text-[12px] font-medium text-background backdrop-blur-sm">
              {activeIndex + 1} / {images.length}
            </span>
          ) : null}
        </button>

        {images.length > 1 ? (
          <ul className="flex gap-2 overflow-x-auto pb-1">
            {images.map((img, index) => (
              <li key={img.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`block overflow-hidden rounded-[var(--radius-md)] border-2 transition ${
                    index === activeIndex ? "border-brand" : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt=""
                    className="size-16 object-cover sm:size-20"
                    loading="lazy"
                  />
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
              src={active.url}
              alt={active.caption ?? title}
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
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
