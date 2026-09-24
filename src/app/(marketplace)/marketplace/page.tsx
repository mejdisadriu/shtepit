import type { Metadata } from "next";
import Link from "next/link";

import { MarketplaceBrowseFilters } from "@/components/marketplace/browse-filters";
import { MarketplaceBrowseHero } from "@/components/marketplace/browse-hero";
import { MarketplaceBrowseQuickActions } from "@/components/marketplace/browse-quick-actions";
import { MarketplaceEmptyResults } from "@/components/marketplace/empty-results";
import { MarketplaceLatestListings } from "@/components/marketplace/browse-latest-listings";
import { MarketplaceListingListRow } from "@/components/marketplace/listing-list-row";
import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import { MarketplacePopularSearches } from "@/components/marketplace/browse-popular-searches";
import { MarketplaceResultsToolbar } from "@/components/marketplace/results-toolbar";
import { MarketplaceResultsViewSessionSync } from "@/components/marketplace/results-view-session-sync";
import { MarketplaceSaveSearchSection } from "@/components/marketplace/save-search-section";
import { MarketplaceScrollReveal } from "@/components/marketplace/marketplace-scroll-reveal";
import { prefillSavedSearchFromListQuery } from "@/lib/marketplace/saved-search-prefill";
import {
  getLatestPublicListings,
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

function hasActiveSearchFilters(query: ReturnType<typeof marketplaceListQuerySchema.parse>) {
  return (
    Boolean(query.q.trim()) ||
    query.transactionType ||
    query.propertyType ||
    query.city ||
    query.neighborhood ||
    query.minPrice !== undefined ||
    query.maxPrice !== undefined ||
    query.bedroomsMin !== undefined ||
    query.bathroomsMin !== undefined ||
    query.page > 1 ||
    query.sort !== "relevance" ||
    query.dir !== "desc"
  );
}

export default async function MarketplaceBrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = marketplaceListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : marketplaceListQuerySchema.parse({});

  const [stats, latest, popular, result] = await Promise.all([
    getPublicMarketplaceStats(),
    getLatestPublicListings(6),
    getPopularMarketplaceLocations({ limit: 8, minCities: 3 }),
    searchPublicListings(query),
  ]);

  const prefill = prefillSavedSearchFromListQuery(query);
  const prefillKey = marketplaceQueryString(query);
  const filteredView = hasActiveSearchFilters(query);

  return (
    <div className="space-y-10">
      <div className="relative left-1/2 w-screen max-w-[100vw] -translate-x-1/2">
        <MarketplaceBrowseHero query={query} stats={stats} />
      </div>

      <MarketplaceBrowseQuickActions />

      {popular ? <MarketplacePopularSearches locations={popular} /> : null}

      <MarketplaceScrollReveal>
        <MarketplaceLatestListings items={latest} />
      </MarketplaceScrollReveal>

      <section id="search-results" className="scroll-mt-24 space-y-6">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
            {filteredView ? "Search results" : "All listings"}
          </h2>
          {filteredView ? (
            <p className="mt-1 text-[14px] text-muted-foreground">
              Filters applied — refine below or clear to browse everything.
            </p>
          ) : null}
        </div>

        <MarketplaceBrowseFilters query={query} />

        {result.items.length === 0 ? (
          <MarketplaceEmptyResults query={query} />
        ) : (
          <>
            <MarketplaceResultsViewSessionSync query={query} />
            <MarketplaceResultsToolbar query={query} total={result.total} />

            {query.view === "list" ? (
              <ul className="divide-y divide-border border-y border-border">
                {result.items.map((item) => (
                  <li key={item.id}>
                    <MarketplaceListingListRow item={item} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result.items.map((item) => (
                  <li key={item.id}>
                    <MarketplaceListingCard item={item} />
                  </li>
                ))}
              </ul>
            )}

            {result.totalPages > 1 ? (
              <nav
                className="flex items-center justify-center gap-6 border-t border-border pt-8 text-[14px]"
                aria-label="Pagination"
              >
                {result.page > 1 ? (
                  <Link
                    href={`/marketplace${marketplaceQueryString(query, { page: result.page - 1 })}`}
                    className="font-medium text-brand hover:underline"
                  >
                    ← Previous
                  </Link>
                ) : (
                  <span className="text-muted-foreground/50">← Previous</span>
                )}
                <span className="text-muted-foreground">
                  Page {result.page} of {result.totalPages}
                </span>
                {result.page < result.totalPages ? (
                  <Link
                    href={`/marketplace${marketplaceQueryString(query, { page: result.page + 1 })}`}
                    className="font-medium text-brand hover:underline"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="text-muted-foreground/50">Next →</span>
                )}
              </nav>
            ) : null}
          </>
        )}
      </section>

      <MarketplaceScrollReveal delayMs={80}>
        <MarketplaceSaveSearchSection prefill={prefill} prefillKey={prefillKey || "default"} />
      </MarketplaceScrollReveal>
    </div>
  );
}
