import Link from "next/link";

import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

export function MarketplaceLatestListings({ items }: { items: PublicListingSummary[] }) {
  if (items.length === 0) return null;

  return (
    <section className="shtepit-section">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="shtepit-section__intro">
          <h2 className="shtepit-section__title">Recently published</h2>
          <p className="shtepit-section__lede">Fresh homes from agencies on Shtëpit Marketplace.</p>
        </div>
        <Link href="#search-results" className="shtepit-text-link">
          View all listings
        </Link>
      </div>
      <ul className="shtepit-listing-grid">
        {items.map((item) => (
          <li key={item.id}>
            <MarketplaceListingCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
