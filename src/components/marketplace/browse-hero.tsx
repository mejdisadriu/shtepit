import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import type { PublicMarketplaceStats } from "@/lib/marketplace/queries";
import { MarketplacePopularRail } from "@/components/marketplace/browse-popular-rail";
import { filterPresentableLocations } from "@/lib/marketplace/listing-presentation";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import {
  InteractiveSearchHero,
  ShtepitAvailabilityStat,
} from "@/components/marketplace/spatial/interactive-search-hero";

export function MarketplaceBrowseHero({
  query,
  stats,
  popular,
}: {
  query: MarketplaceListQuery;
  stats: PublicMarketplaceStats;
  popular: PopularMarketplaceLocation[] | null;
}) {
  const areas = popular ? filterPresentableLocations(popular) : [];

  return (
    <>
      <InteractiveSearchHero
        query={query}
        availabilityLine={<ShtepitAvailabilityStat count={stats.listingCount} />}
        popularAreas={areas}
      />
      <div className="shtepit-browse-below-hero mx-auto w-full max-w-6xl lg:max-w-[1180px]">
        <MarketplacePopularRail locations={areas} />
      </div>
    </>
  );
}
