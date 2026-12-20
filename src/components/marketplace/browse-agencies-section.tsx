import Link from "next/link";

import type { PublicAgencySummary } from "@/lib/marketplace/queries";

export function MarketplaceBrowseAgenciesSection({
  agencies,
}: {
  agencies: PublicAgencySummary[];
}) {
  if (agencies.length === 0) return null;

  return (
    <section className="shtepit-section" aria-labelledby="agencies-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="shtepit-section__intro">
          <h2 id="agencies-heading" className="shtepit-section__title">
            Participating agencies
          </h2>
          <p className="shtepit-section__lede">
            Professional agencies publishing on Shtëpit — browse their storefronts.
          </p>
        </div>
        <Link href="/agencies" className="shtepit-text-link">
          All agencies
        </Link>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {agencies.slice(0, 6).map((agency) => (
          <li key={agency.slug}>
            <Link
              href={`/agencies/${agency.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface/80 p-4 transition hover:border-border-strong hover:bg-surface"
            >
              {agency.showLogo && agency.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={agency.logo}
                  alt=""
                  className="size-12 shrink-0 rounded-lg border border-border object-cover"
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand-subtle font-display text-lg font-semibold text-brand">
                  {agency.showAgencyName ? agency.name.slice(0, 1).toUpperCase() : "A"}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-[17px] font-semibold text-foreground">
                  {agency.showAgencyName ? agency.name : "Agency"}
                </p>
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  {agency.listingCount}{" "}
                  {agency.listingCount === 1 ? "active listing" : "active listings"}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}