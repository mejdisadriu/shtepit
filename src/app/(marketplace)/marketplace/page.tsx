import type { Metadata } from "next";
import Link from "next/link";

import { SaveMarketplaceSearchForm } from "@/components/marketplace/save-search-form";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";
import { prefillSavedSearchFromListQuery } from "@/lib/marketplace/saved-search-prefill";
import { searchPublicListings } from "@/lib/marketplace/queries";
import { formatPropertyPrice, TRANSACTION_LABELS } from "@/lib/properties/domain";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Browse active listings from participating agencies.",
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

  return (
    <div className="space-y-8">
      <PageHeader
        title="Find a home"
        description="Listings from agencies that opted in to the public marketplace."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
      <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1">
          <label htmlFor="q" className="text-[12px] font-medium text-muted-foreground">
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={query.q}
            placeholder="City, neighborhood, or keywords"
            className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm"
          />
        </div>
        <button
          type="submit"
          className="h-10 rounded-[var(--radius-md)] bg-brand px-4 text-sm font-medium text-brand-foreground"
        >
          Search
        </button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="No listings match"
          description="Try different keywords, or check back when more agencies publish listings."
        />
      ) : (
        <>
          <p className="text-[13px] text-muted-foreground">
            {result.total} listing{result.total === 1 ? "" : "s"}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/marketplace/${item.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface shadow-subtle transition hover:border-border-strong"
                >
                  <div className="aspect-[4/3] bg-muted">
                    {item.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.coverImageUrl}
                        alt=""
                        className="size-full object-cover transition group-hover:scale-[1.02]"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-4">
                    <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {TRANSACTION_LABELS[item.transactionType as keyof typeof TRANSACTION_LABELS]}{" "}
                      · {formatPropertyPrice(item.price, item.currency) ?? "Price on request"}
                    </p>
                    <p className="text-[12px] text-muted-foreground">
                      {[item.neighborhood, item.city].filter(Boolean).join(", ") || "Location TBD"}
                    </p>
                    {item.agency.showName && item.agency.name ? (
                      <p className="mt-auto pt-2 text-[11px] text-muted-foreground/80">
                        {item.agency.name}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {result.totalPages > 1 ? (
            <nav className="flex items-center justify-center gap-4 text-[13px]">
              {result.page > 1 ? (
                <Link
                  href={`/marketplace${marketplaceQueryString(query, { page: result.page - 1 })}`}
                  className="text-brand hover:underline"
                >
                  Previous
                </Link>
              ) : null}
              <span className="text-muted-foreground">
                Page {result.page} of {result.totalPages}
              </span>
              {result.page < result.totalPages ? (
                <Link
                  href={`/marketplace${marketplaceQueryString(query, { page: result.page + 1 })}`}
                  className="text-brand hover:underline"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <SaveMarketplaceSearchForm prefill={prefill} />
        </aside>
      </div>
    </div>
  );
}
