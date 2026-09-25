"use client";

import Link from "next/link";

import { MarketplaceEmptyNotifyCta } from "@/components/marketplace/empty-notify-cta";
import { LiquidGlassSurface } from "@/components/marketplace/spatial/liquid-glass-surface";
import { CursorLightField } from "@/components/marketplace/spatial/cursor-light-field";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export function MarketplaceEmptyResults({ query }: { query: MarketplaceListQuery }) {
  const hasFilters =
    Boolean(query.q.trim()) ||
    query.transactionType ||
    query.propertyType ||
    query.city ||
    query.neighborhood ||
    query.minPrice !== undefined ||
    query.maxPrice !== undefined ||
    query.bedroomsMin !== undefined ||
    query.bathroomsMin !== undefined;

  return (
    <div className="space-y-8">
      <MarketplaceEmptyNotifyCta />

      <CursorLightField className="block rounded-[var(--radius-xl)]">
        <LiquidGlassSurface material="architectural" depth={2} className="spatial-empty-stage">
          <div className="spatial-empty-stage__grid" aria-hidden />
          <div className="relative z-[1] space-y-4 text-center">
            <p className="spatial-type-label">Nothing here yet</p>
            <h3 className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground">
              {hasFilters ? "No properties match this search" : "The catalog is still opening"}
            </h3>
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-muted-foreground">
              {hasFilters
                ? "Try expanding your search — widen budget, switch sale and rent, or explore a nearby area."
                : "Listings appear as agencies publish them. You can browse rentals or set an alert below."}
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              {hasFilters ? (
                <Link
                  href="/marketplace"
                  className="magnetic-control brand-glow-button inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold"
                >
                  View all listings
                </Link>
              ) : null}
              <Link
                href={`/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`}
                className="magnetic-control brand-glow-button inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold"
              >
                Browse rentals
              </Link>
            </div>
          </div>
        </LiquidGlassSurface>
      </CursorLightField>
    </div>
  );
}
