"use client";

import { useCallback, useState } from "react";
import { ImageIcon, LayoutGrid, Video } from "lucide-react";

import { ListingComingSoonButton } from "@/components/marketplace/listing-coming-soon-control";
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

function GalleryPills({
  photoCount,
  onOpenPhotos,
}: {
  photoCount: number;
  onOpenPhotos: () => void;
}) {
  const photosDisabled = photoCount === 0;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        disabled={photosDisabled}
        onClick={onOpenPhotos}
        className={`inline-flex items-center gap-2 rounded-full border border-border/70 bg-[var(--glass-bg-strong)] px-3.5 py-2 text-[13px] font-medium backdrop-blur-md transition ${
          photosDisabled
            ? "cursor-not-allowed text-muted-foreground opacity-55"
            : "text-foreground hover:border-border-strong"
        }`}
      >
        <ImageIcon className="size-4 shrink-0 text-brand" aria-hidden />
        Photos ({photoCount})
      </button>
      <ListingComingSoonButton variant="pill">
        <LayoutGrid className="size-4 shrink-0" aria-hidden />
        Floorplans
      </ListingComingSoonButton>
      <ListingComingSoonButton variant="pill">
        <Video className="size-4 shrink-0" aria-hidden />
        Virtual Tour
      </ListingComingSoonButton>
    </div>
  );
}

export function ListingGallerySection({
  images,
  title,
  propertyId,
}: {
  images: GalleryImage[];
  title: string;
  propertyId: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openLightbox = useCallback((index: number) => {
    if (images.length === 0) return;
    setLightboxIndex(index);
    setActiveIndex(index);
    setLightboxOpen(true);
  }, [images.length]);

  const lightboxImage = images[lightboxIndex] ?? images[0];
  const active = images[activeIndex] ?? images[0];

  const showPrev = useCallback(() => {
    setLightboxIndex((i) => (i <= 0 ? images.length - 1 : i - 1));
  }, [images.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((i) => (i >= images.length - 1 ? 0 : i + 1));
  }, [images.length]);

  const multiLayout = images.length >= 2;
  const viewName = `listing-${propertyId}`;

  return (
    <>
      {!active ? (
        <div className="flex aspect-[16/10] items-center justify-center rounded-[var(--radius-xl)] border border-border bg-muted text-muted-foreground">
          No photos yet
        </div>
      ) : multiLayout ? (
        <div className="grid min-h-[16rem] gap-2 sm:min-h-[20rem] lg:grid-cols-[7fr_3fr] lg:min-h-[22rem]">
          <button
            type="button"
            className="listing-gallery-hero relative min-h-[12rem] overflow-hidden rounded-[var(--radius-xl)] border border-border bg-muted text-left lg:min-h-0 lg:h-full"
            style={{ viewTransitionName: viewName }}
            onClick={() => openLightbox(activeIndex)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={active.caption ?? title}
              className="size-full object-cover"
              fetchPriority="high"
            />
            <span className="absolute bottom-3 right-3 rounded-full bg-foreground/75 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-background backdrop-blur-sm">
              {activeIndex + 1}/{images.length}
            </span>
          </button>

          <div className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:grid-rows-3 lg:h-full lg:min-h-0">
            {Array.from({ length: SIDE_TILE_COUNT }, (_, slot) => slot + 1)
              .filter((index) => index < images.length)
              .map((index) => {
                const img = images[index]!;
                const overflowCount = Math.max(0, images.length - (1 + SIDE_TILE_COUNT));
                const sideIndices = Array.from({ length: SIDE_TILE_COUNT }, (_, i) => i + 1).filter(
                  (i) => i < images.length,
                );
                const lastSideIndex = sideIndices[sideIndices.length - 1];
                const isOverflowTile = overflowCount > 0 && index === lastSideIndex;

                return (
                  <button
                    key={img.id}
                    type="button"
                    className="relative min-h-[5rem] overflow-hidden rounded-[var(--radius-lg)] border border-border bg-muted lg:min-h-0 lg:h-full"
                    onClick={() => openLightbox(isOverflowTile ? 1 + SIDE_TILE_COUNT : index)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.caption ?? ""} className="size-full object-cover" />
                    {img.caption && !isOverflowTile ? (
                      <span className="absolute bottom-2 left-2 max-w-[90%] truncate rounded-md bg-foreground/70 px-2 py-0.5 text-[10px] text-background">
                        {img.caption}
                      </span>
                    ) : null}
                    {isOverflowTile ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-foreground/60 text-[15px] font-semibold text-background">
                        +{overflowCount} photos
                      </span>
                    ) : null}
                  </button>
                );
              })}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="listing-gallery-hero relative block w-full overflow-hidden rounded-[var(--radius-xl)] border border-border bg-muted text-left"
          style={{ viewTransitionName: viewName }}
          onClick={() => openLightbox(0)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.url}
            alt={active.caption ?? title}
            className="aspect-[16/10] w-full object-cover"
            fetchPriority="high"
          />
        </button>
      )}

      <GalleryPills photoCount={images.length} onOpenPhotos={() => openLightbox(0)} />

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
