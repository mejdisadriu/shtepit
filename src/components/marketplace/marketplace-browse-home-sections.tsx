import { MarketplaceBrowseAgenciesSection } from "@/components/marketplace/browse-agencies-section";
import { MarketplaceFeaturedStrip } from "@/components/marketplace/browse-featured-strip";
import { MarketplaceLatestListings } from "@/components/marketplace/browse-latest-listings";
import { MarketplaceBrowseQuickActions } from "@/components/marketplace/browse-quick-actions";
import { MarketplacePopularSearches } from "@/components/marketplace/browse-popular-searches";
import { MarketplaceToolsSection } from "@/components/marketplace/marketplace-tools-section";
import { MarketplaceScrollReveal } from "@/components/marketplace/marketplace-scroll-reveal";
import type { PopularMarketplaceLocation, PublicAgencySummary, PublicListingSummary } from "@/lib/marketplace/queries";
import { filterPresentableLocations } from "@/lib/marketplace/listing-presentation";

export function MarketplaceBrowseHomeSections({
  featured,
  latest,
  popular,
  agencies,
}: {
  featured: PublicListingSummary[];
  latest: PublicListingSummary[];
  popular: PopularMarketplaceLocation[] | null;
  agencies: PublicAgencySummary[];
}) {
  const areas = popular ? filterPresentableLocations(popular) : [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-0 sm:px-1 lg:max-w-[1180px]">
      <MarketplaceBrowseQuickActions />

      {areas.length > 0 ? (
        <MarketplaceScrollReveal>
          <MarketplacePopularSearches locations={areas} />
        </MarketplaceScrollReveal>
      ) : null}

      {featured.length > 0 ? (
        <MarketplaceScrollReveal delayMs={40}>
          <MarketplaceFeaturedStrip items={featured} className="shtepit-section" />
        </MarketplaceScrollReveal>
      ) : null}

      {latest.length > 0 ? (
        <MarketplaceScrollReveal delayMs={60}>
          <MarketplaceLatestListings items={latest} />
        </MarketplaceScrollReveal>
      ) : null}

      <MarketplaceScrollReveal delayMs={80}>
        <MarketplaceBrowseAgenciesSection agencies={agencies} />
      </MarketplaceScrollReveal>

      <MarketplaceScrollReveal delayMs={100}>
        <MarketplaceToolsSection />
      </MarketplaceScrollReveal>
    </div>
  );
}