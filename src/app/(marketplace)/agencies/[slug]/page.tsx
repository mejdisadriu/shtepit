import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MarketplaceListingCard } from "@/components/marketplace/listing-card";
import { getPublicAgencyBySlug, searchPublicListings } from "@/lib/marketplace/queries";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agency = await getPublicAgencyBySlug(slug);
  if (!agency) return { title: "Agency not found" };
  const title = agency.showAgencyName ? agency.name : "Agency profile";
  return {
    title,
    description: `Browse ${agency.listingCount} active listings from this agency on Shtëpit.`,
    robots: { index: true, follow: true },
  };
}

export default async function MarketplaceAgencyProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const agency = await getPublicAgencyBySlug(slug);
  if (!agency) notFound();

  const query = marketplaceListQuerySchema.parse({ agencySlug: slug, pageSize: 24 });
  const result = await searchPublicListings(query);

  return (
    <div className="mx-auto max-w-6xl space-y-8 lg:max-w-[1180px]">
      <nav className="text-[13px] text-muted-foreground">
        <Link href="/agencies" className="font-medium text-brand hover:underline">
          ← All agencies
        </Link>
      </nav>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        {agency.showLogo && agency.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={agency.logo}
            alt=""
            className="size-20 rounded-xl border border-border object-cover"
          />
        ) : (
          <span className="flex size-20 items-center justify-center rounded-xl bg-brand-subtle font-display text-2xl font-semibold text-brand">
            {agency.showAgencyName ? agency.name.slice(0, 1).toUpperCase() : "A"}
          </span>
        )}
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
            {agency.showAgencyName ? agency.name : "Agency"}
          </h1>
          <p className="mt-1 text-[15px] text-muted-foreground tabular-nums">
            {agency.listingCount} active listing{agency.listingCount === 1 ? "" : "s"}
          </p>
          {agency.publicContactPhone ? (
            <p className="mt-2 text-[14px] text-muted-foreground">
              <span className="text-foreground">Phone:</span>{" "}
              <a
                href={`tel:${agency.publicContactPhone.replace(/\s/g, "")}`}
                className="font-medium text-brand hover:underline"
              >
                {agency.publicContactPhone}
              </a>
            </p>
          ) : null}
        </div>
      </header>

      {result.items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface/80 px-5 py-10 text-center text-muted-foreground">
          No active listings right now.
        </p>
      ) : (
        <>
          <ul className="shtepit-listing-grid">
            {result.items.map((item) => (
              <li key={item.id}>
                <MarketplaceListingCard item={item} />
              </li>
            ))}
          </ul>
          {result.totalPages > 1 ? (
            <p className="text-center text-[14px]">
              <Link
                href={`/${marketplaceQueryString(query, { page: 2 })}#listings`}
                className="font-medium text-brand hover:underline"
              >
                View more on main search
              </Link>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}