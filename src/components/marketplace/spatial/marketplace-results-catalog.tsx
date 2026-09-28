import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { MarketplaceListingCard } from "@/components/marketplace/listing-card";

export function MarketplaceResultsCatalog({
  items,
  areaLabel: _areaLabel,
}: {
  items: PublicListingSummary[];
  areaLabel: string | null;
}) {
  if (items.length === 0) return null;

  return (
    <ul className="shtepit-listing-grid">
      {items.map((item) => (
        <li key={item.id}>
          <MarketplaceListingCard item={item} />
        </li>
      ))}
    </ul>
  );
}
