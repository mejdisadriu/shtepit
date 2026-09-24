import type { Metadata } from "next";
import Link from "next/link";

import { MarketplaceBrowseFilters } from "@/components/marketplace/browse-filters";
import { MarketplaceBrowseHero } from "@/components/marketplace/browse-hero";
import { MarketplaceEmptyResults } from "@/components/marketplace/empty-results";
import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import { MarketplaceSaveSearchSection } from "@/components/marketplace/save-search-section";
import { prefillSavedSearchFromListQuery } from "@/lib/marketplace/saved-search-prefill";
import { searchPublicListings } from "@/lib/marketplace/queries";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export const metadata: Metadata = {
  title: "Find a home",
  description: "Browse active listings from participating agencies on NEXA Marketplace.",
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

  const result = await searchPublicListings(query);
  const prefill = prefillSavedSearchFromListQuery(query);
  const prefillKey = marketplaceQueryString(query);

  return (
    <div className="space-y-10">
      <MarketplaceBrowseHero query={query} />

      <MarketplaceBrowseFilters query={query} />

      {result.items.length === 0 ? (
        <MarketplaceEmptyResults query={query} />
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[15px] text-muted-foreground">
              <span className="font-semibold text-foreground">{result.total}</span>{" "}
              {result.total === 1 ? "home" : "homes"}
            </p>
          </div>

          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <li key={item.id}>
                <MarketplaceListingCard item={item} />
              </li>
            ))}
          </ul>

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

      <MarketplaceSaveSearchSection prefill={prefill} prefillKey={prefillKey || "default"} />
    </div>
  );
}
