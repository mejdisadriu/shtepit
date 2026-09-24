import Link from "next/link";

import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export function MarketplacePopularSearches({
  locations,
}: {
  locations: PopularMarketplaceLocation[];
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
          Popular searches
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Browse listings in areas where agencies are most active right now.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((loc) => (
          <li key={loc.city}>
            <Link
              href={`/marketplace${marketplaceQueryString(
                marketplaceListQuerySchema.parse({ city: loc.city }),
              )}`}
              className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-4 shadow-subtle transition hover:border-border-strong hover:shadow-raised"
            >
              <span className="font-medium text-foreground">{loc.city}</span>
              <span className="text-[13px] text-muted-foreground">
                {loc.listingCount} {loc.listingCount === 1 ? "listing" : "listings"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
