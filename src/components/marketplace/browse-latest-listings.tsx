import Link from "next/link";

import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

export function MarketplaceLatestListings({ items }: { items: PublicListingSummary[] }) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
            Latest listings
          </h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            Recently published homes from participating agencies.
          </p>
        </div>
        <Link href="#search-results" className="text-[13px] font-medium text-brand hover:underline">
          Search all listings
        </Link>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <MarketplaceListingCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
