import type { Metadata } from "next";

import { BrowseAllListingsSection } from "@/components/marketplace/browse-all-listings";
import { MarketplaceBrowseHero } from "@/components/marketplace/browse-hero";
import { MarketplaceScrollReveal } from "@/components/marketplace/marketplace-scroll-reveal";
import { MarketplaceSaveSearchSection } from "@/components/marketplace/save-search-section";
import { prefillSavedSearchFromListQuery } from "@/lib/marketplace/saved-search-prefill";
import {
  getPopularMarketplaceLocations,
  getPublicMarketplaceStats,
  searchPublicListings,
} from "@/lib/marketplace/queries";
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
  const raw = await searchParams;
  const parsed = marketplaceListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : marketplaceListQuerySchema.parse({});

  const [stats, popular, result] = await Promise.all([
    getPublicMarketplaceStats(),
    getPopularMarketplaceLocations({ limit: 8, minCities: 3 }),
    searchPublicListings(query),
  ]);

  const prefill = prefillSavedSearchFromListQuery(query);
  const prefillKey = marketplaceQueryString(query);

  return (
    <div className="shtepit-browse space-y-6 sm:space-y-8">
      <MarketplaceBrowseHero query={query} stats={stats} popular={popular} />

      <BrowseAllListingsSection query={query} result={result} />

      <MarketplaceScrollReveal delayMs={80}>
        <MarketplaceSaveSearchSection prefill={prefill} prefillKey={prefillKey || "default"} />
      </MarketplaceScrollReveal>
    </div>
  );
}
