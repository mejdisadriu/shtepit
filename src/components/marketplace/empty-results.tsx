import Link from "next/link";

import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export function MarketplaceEmptyResults({ query }: { query: MarketplaceListQuery }) {
  const hasFilters =
    Boolean(query.q.trim()) ||
    query.transactionType ||
    query.propertyType ||
    query.city ||
    query.minPrice !== undefined ||
    query.maxPrice !== undefined ||
    query.bedroomsMin !== undefined;

  return (
    <div className="rounded-[var(--radius-xl)] border border-dashed border-border bg-surface px-6 py-14 text-center sm:px-12">
      <p className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">
        No homes match right now
      </p>
      <p className="mx-auto mt-3 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground">
        {hasFilters
          ? "Try widening your budget, switching between sale and rent, or searching a nearby area. New listings are added regularly."
          : "Listings appear here as agencies publish them. Check back soon, or save a search to get notified by email."}
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {hasFilters ? (
          <Link
            href="/marketplace"
            className="inline-flex h-11 items-center rounded-[var(--radius-lg)] bg-brand px-6 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
          >
            View all listings
          </Link>
        ) : null}
        <Link
          href={`/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`}
          className="inline-flex h-11 items-center rounded-[var(--radius-lg)] border border-border bg-surface px-6 text-sm font-semibold text-foreground hover:border-border-strong"
        >
          Browse rentals
        </Link>
      </div>
    </div>
  );
}
