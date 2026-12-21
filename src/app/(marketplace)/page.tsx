import type { Metadata } from "next";

import { BrowseAllListingsSection } from "@/components/marketplace/browse-all-listings";
import { MarketplaceBrowseHero } from "@/components/marketplace/browse-hero";
import { MarketplaceBrowseHomeSections } from "@/components/marketplace/marketplace-browse-home-sections";
import { MarketplaceScrollReveal } from "@/components/marketplace/marketplace-scroll-reveal";
import { MarketplaceSaveSearchSection } from "@/components/marketplace/save-search-section";
import { isMarketplaceBrowseHome } from "@/lib/marketplace/browse-home";
import { prefillSavedSearchFromListQuery } from "@/lib/marketplace/saved-search-prefill";
import {
  getFeaturedPublicListings,
  getLatestPublicListings,
  getPopularMarketplaceLocations,
  getPublicMarketplaceStats,
  listPublicAgencies,
  searchPublicListings,
} from "@/lib/marketplace/queries";
import { marketplaceSchemaPageGuard } from "@/lib/marketplace/schema-page-guard";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export const metadata: Metadata = {
  title: "Find a home",
  description: "Browse homes for sale and rent on Shtepit.com — curated listings from local agencies.",
  robots: { index: true, follow: true },
};

export const dynamic = "force-dynamic";

export default async function MarketplaceBrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const blocked = await marketplaceSchemaPageGuard();
  if (blocked) return blocked;

  const raw = await searchParams;
  const parsed = marketplaceListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : marketplaceListQuerySchema.parse({});

  const showHomeSections = isMarketplaceBrowseHome(query);

  const [stats, popular, result, latest, featured, agencies] = await Promise.all([
    getPublicMarketplaceStats(),
    getPopularMarketplaceLocations({ limit: 8, minCities: 3 }),
    searchPublicListings(query),
    showHomeSections ? getLatestPublicListings(6) : Promise.resolve([]),
    showHomeSections ? getFeaturedPublicListings(4) : Promise.resolve([]),
    showHomeSections ? listPublicAgencies({ limit: 12 }) : Promise.resolve([]),
  ]);

  const prefill = prefillSavedSearchFromListQuery(query);
  const prefillKey = marketplaceQueryString(query);

  return (
    <div className="shtepit-browse space-y-4 sm:space-y-5">
      <MarketplaceBrowseHero query={query} stats={stats} popular={popular} />

      {showHomeSections ? (
        <MarketplaceBrowseHomeSections
          featured={featured}
          latest={latest}
          popular={popular}
          agencies={agencies}
        />
      ) : null}

      <BrowseAllListingsSection query={query} result={result} />

      <MarketplaceScrollReveal delayMs={80}>
        <MarketplaceSaveSearchSection prefill={prefill} prefillKey={prefillKey || "default"} />
      </MarketplaceScrollReveal>
    </div>
  );
}
