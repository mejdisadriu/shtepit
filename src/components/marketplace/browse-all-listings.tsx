"use client";

import Link from "next/link";

import { MarketplaceLanguageSwitcher } from "@/components/marketplace/marketplace-language-switcher";
import { BrowseListingTypeFilter } from "@/components/marketplace/browse-listing-type-filter";
import { BrowseListingsToolbar } from "@/components/marketplace/browse-listings-toolbar";
import { BrowseMarketplaceMap } from "@/components/marketplace/browse-marketplace-map";
import { MarketplaceListingListRow } from "@/components/marketplace/listing-list-row";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { MarketplaceResultsCatalog } from "@/components/marketplace/spatial/marketplace-results-catalog";
import { MarketplaceResultsViewSessionSync } from "@/components/marketplace/results-view-session-sync";
import type { PaginatedPublicListings } from "@/lib/marketplace/queries";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceQueryString } from "@/lib/validation/marketplace";

export function BrowseAllListingsSection({
  query,
  result,
}: {
  query: MarketplaceListQuery;
  result: PaginatedPublicListings;
}) {
  const { t } = useMarketplaceLocale();
  const view = query.view;

  return (
    <section
      id="listings"
      className="shtepit-browse-listings scroll-mt-24 mx-auto w-full max-w-6xl space-y-4 px-0 sm:space-y-5 sm:px-1 lg:max-w-[1180px]"
    >
      <MarketplaceResultsViewSessionSync query={query} />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
              {t.browse.allListings}
            </h2>
            <p className="mt-1 text-[14px] text-muted-foreground tabular-nums">
              {result.total} {result.total === 1 ? t.availability.one : t.availability.many}
            </p>
          </div>
          <MarketplaceLanguageSwitcher className="shtepit-lang-switch--browse shrink-0" />
        </div>

        <BrowseListingTypeFilter query={query} />
        <BrowseListingsToolbar query={query} />
      </div>

      {view === "map" ? (
        <BrowseMarketplaceMap query={query} />
      ) : result.items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface/80 px-5 py-10 text-center text-[15px] text-muted-foreground">
          {t.browse.empty}
        </p>
      ) : (
        <>
          {view === "list" ? (
            <ul className="shtepit-listing-list">
              {result.items.map((item) => (
                <li key={item.id}>
                  <MarketplaceListingListRow item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <MarketplaceResultsCatalog items={result.items} areaLabel={null} />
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
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
