import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import type { PublicMarketplaceStats } from "@/lib/marketplace/queries";
import { InteractiveSearchHero } from "@/components/marketplace/spatial/interactive-search-hero";

function trustLine(stats: PublicMarketplaceStats): string {
  const listingWord = stats.listingCount === 1 ? "property" : "properties";
  const agencyWord = stats.agencyCount === 1 ? "agency" : "agencies";
  if (stats.listingCount === 0) {
    return `Listings from participating agencies ${stats.trustSuffix}`;
  }
  return `${stats.listingCount.toLocaleString()} ${listingWord} from ${stats.agencyCount.toLocaleString()} ${agencyWord} ${stats.trustSuffix}`;
}

export function MarketplaceBrowseHero({
  query,
  stats,
}: {
  query: MarketplaceListQuery;
  stats: PublicMarketplaceStats;
}) {
  return <InteractiveSearchHero query={query} trustLine={trustLine(stats)} />;
}
