import Link from "next/link";

import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { cn } from "@/lib/utils";

export function MarketplaceFeaturedStrip({
  items,
  className,
}: {
  items: PublicListingSummary[];
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section className={cn("shtepit-featured-strip", className)} aria-label="Featured homes">
      <div className="mb-3 flex items-end justify-between gap-2">
        <h2 className="shtepit-featured-strip__title">Featured homes</h2>
        <Link href="#search-results" className="shtepit-text-link text-[12px]">
          View all
        </Link>
      </div>
      <ul className="shtepit-featured-strip__grid">
        {items.map((item) => (
          <li key={item.id}>
            <MarketplaceListingCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
