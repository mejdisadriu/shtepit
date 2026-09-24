import Link from "next/link";

import { MarketplaceEmptyNotifyCta } from "@/components/marketplace/empty-notify-cta";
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

      <div className="rounded-[var(--radius-xl)] border border-dashed border-border bg-surface px-6 py-8 text-center sm:px-10">
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {hasFilters
            ? "You can also widen your budget, switch between sale and rent, or try a nearby area."
            : "Listings appear here as agencies publish them. Check back soon, or use the alert form below."}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {hasFilters ? (
            <Link
              href="/marketplace"
              className="inline-flex h-10 items-center rounded-[var(--radius-lg)] border border-border bg-surface px-5 text-[13px] font-semibold text-foreground hover:border-border-strong"
            >
              View all listings
            </Link>
          ) : null}
          <Link
            href={`/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`}
            className="inline-flex h-10 items-center rounded-[var(--radius-lg)] border border-border bg-surface px-5 text-[13px] font-semibold text-foreground hover:border-border-strong"
          >
            Browse rentals
          </Link>
        </div>
      </div>
    </div>
  );
}
