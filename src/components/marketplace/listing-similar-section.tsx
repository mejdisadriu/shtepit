import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

export function ListingSimilarSection({ items }: { items: PublicListingSummary[] }) {
  if (items.length === 0) return null;

  return (
    <section className="shtepit-section" aria-labelledby="similar-listings-heading">
      <div className="shtepit-section__intro">
        <h2 id="similar-listings-heading" className="shtepit-section__title">
          Similar properties
        </h2>
        <p className="shtepit-section__lede">Same area and price range — hand-picked from live inventory.</p>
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