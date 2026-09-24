import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import type { PublicMarketplaceStats } from "@/lib/marketplace/queries";
import { MarketplaceScrollReveal } from "@/components/marketplace/marketplace-scroll-reveal";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  type PropertyType,
} from "@/lib/crm/domain";

const HERO_PROPERTY_TYPES: PropertyType[] = [
  "apartment",
  "house",
  "villa",
  "townhouse",
  "studio",
  "land",
];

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
  return (
    <section className="relative overflow-hidden border-y border-border bg-surface">
      <div className="hero-glow pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-brand">
            Shtepit.com
          </p>
          <h1 className="font-display mt-3 text-balance text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[3rem]">
            Find a home you&apos;ll love
          </h1>
          <MarketplaceScrollReveal>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-[16px] leading-relaxed text-muted-foreground">
              Search curated sale and rent listings from trusted local agencies — with alerts when
              something new matches you.
            </p>
          </MarketplaceScrollReveal>

          <form
            method="get"
            action="/marketplace"
            className="mx-auto mt-8 max-w-3xl"
          >
            {query.transactionType ? (
              <input type="hidden" name="transactionType" value={query.transactionType} />
            ) : null}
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

            <div className="flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border-strong bg-input shadow-raised sm:flex-row sm:items-stretch">
              <label className="sr-only" htmlFor="marketplace-hero-q">
                Search listings
              </label>
              <input
                id="marketplace-hero-q"
                name="q"
                defaultValue={query.q}
                placeholder="City, neighborhood, or keywords"
                className="min-h-14 flex-1 border-0 bg-transparent px-4 text-[16px] placeholder:text-muted-foreground focus-visible:outline-none sm:px-5"
              />
              <div className="flex border-t border-border sm:border-l sm:border-t-0">
                <label className="sr-only" htmlFor="marketplace-hero-type">
                  Property type
                </label>
                <select
                  id="marketplace-hero-type"
                  name="propertyType"
                  defaultValue={query.propertyType ?? ""}
                  className="h-14 min-w-[9rem] flex-1 border-0 bg-transparent px-3 text-[14px] text-foreground focus-visible:outline-none sm:min-w-[10.5rem] sm:px-4"
                >
                  <option value="">All types</option>
                  {HERO_PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PROPERTY_TYPE_LABELS[t]}
                    </option>
                  ))}
                  {query.propertyType &&
                  !HERO_PROPERTY_TYPES.includes(query.propertyType as PropertyType) &&
                  (PROPERTY_TYPES as readonly string[]).includes(query.propertyType) ? (
                    <option value={query.propertyType}>
                      {PROPERTY_TYPE_LABELS[query.propertyType as PropertyType]}
                    </option>
                  ) : null}
                </select>
                <button
                  type="submit"
                  className="brand-glow-button min-h-14 shrink-0 rounded-full bg-brand px-6 text-[15px] font-semibold text-brand-foreground hover:bg-brand-hover sm:px-8"
                >
                  Search
                </button>
              </div>
            </div>
          </form>

          <p className="mt-4 text-[13px] text-muted-foreground">{trustLine(stats)}</p>
        </div>
      </div>
    </section>
  );
}
