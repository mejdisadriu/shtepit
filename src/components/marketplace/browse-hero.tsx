import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

export function MarketplaceBrowseHero({ query }: { query: MarketplaceListQuery }) {
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface px-5 py-10 sm:px-10 sm:py-14">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 100% 0%, var(--brand-subtle) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 0% 100%, oklch(0.92 0.02 85) 0%, transparent 50%)",
        }}
      />
      <div className="relative mx-auto max-w-2xl text-center">
        <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-brand">NEXA Marketplace</p>
        <h1 className="font-display mt-3 text-balance text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground sm:text-[2.75rem]">
          Find a home you&apos;ll love
        </h1>
        <p className="mx-auto mt-4 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground">
          Curated listings from trusted local agencies — search by location, budget, and the details that matter
          to you.
        </p>

        <form method="get" className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-stretch">
          {query.transactionType ? (
            <input type="hidden" name="transactionType" value={query.transactionType} />
          ) : null}
          {query.propertyType ? <input type="hidden" name="propertyType" value={query.propertyType} /> : null}
          {query.minPrice !== undefined ? (
            <input type="hidden" name="minPrice" value={query.minPrice} />
          ) : null}
          {query.maxPrice !== undefined ? (
            <input type="hidden" name="maxPrice" value={query.maxPrice} />
          ) : null}
          {query.bedroomsMin !== undefined ? (
            <input type="hidden" name="bedroomsMin" value={query.bedroomsMin} />
          ) : null}
          {query.bathroomsMin !== undefined ? (
            <input type="hidden" name="bathroomsMin" value={query.bathroomsMin} />
          ) : null}
          {query.city ? <input type="hidden" name="city" value={query.city} /> : null}
          {query.sort !== "relevance" ? <input type="hidden" name="sort" value={query.sort} /> : null}
          {query.dir !== "desc" ? <input type="hidden" name="dir" value={query.dir} /> : null}
          <label className="sr-only" htmlFor="marketplace-q">
            Search listings
          </label>
          <input
            id="marketplace-q"
            name="q"
            defaultValue={query.q}
            placeholder="City, neighborhood, or keywords"
            className="h-12 min-h-12 flex-1 rounded-[var(--radius-lg)] border border-border-strong bg-input px-4 text-[15px] shadow-subtle placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <button
            type="submit"
            className="h-12 shrink-0 rounded-[var(--radius-lg)] bg-brand px-6 text-[15px] font-semibold text-brand-foreground transition hover:bg-brand-hover"
          >
            Search
          </button>
        </form>
      </div>
    </section>
  );
}
