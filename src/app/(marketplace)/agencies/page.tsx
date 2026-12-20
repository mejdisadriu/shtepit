import type { Metadata } from "next";
import Link from "next/link";

import { listPublicAgencies } from "@/lib/marketplace/queries";

export const metadata: Metadata = {
  title: "Real estate agencies",
  description: "Agencies publishing listings on Shtëpit — browse their active inventory.",
  robots: { index: true, follow: true },
};

export const dynamic = "force-dynamic";

export default async function MarketplaceAgenciesPage() {
  const agencies = await listPublicAgencies({ limit: 48 });

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <nav className="mb-4 text-[13px] text-muted-foreground">
          <Link href="/" className="font-medium text-brand hover:underline">
            ← Home
          </Link>
        </nav>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
          Real estate agencies
        </h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {agencies.length === 0
            ? "No agencies are publishing on the marketplace yet."
            : `${agencies.length} agenc${agencies.length === 1 ? "y" : "ies"} with active listings.`}
        </p>
      </div>

      {agencies.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {agencies.map((agency) => (
            <li key={agency.slug}>
              <Link
                href={`/agencies/${agency.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface/80 p-4 transition hover:border-border-strong"
              >
                {agency.showLogo && agency.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={agency.logo}
                    alt=""
                    className="size-14 rounded-lg border border-border object-cover"
                  />
                ) : (
                  <span className="flex size-14 items-center justify-center rounded-lg bg-brand-subtle font-display text-xl font-semibold text-brand">
                    {agency.showAgencyName ? agency.name.slice(0, 1).toUpperCase() : "A"}
                  </span>
                )}
                <div>
                  <p className="font-display text-lg font-semibold text-foreground">
                    {agency.showAgencyName ? agency.name : "Agency"}
                  </p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {agency.listingCount} active listings
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}