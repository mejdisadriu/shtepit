import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import { getPublicListingById } from "@/lib/marketplace/queries";
import {
  AMENITY_LABELS,
  formatPropertyPrice,
  TRANSACTION_LABELS,
  type Amenity,
} from "@/lib/properties/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}): Promise<Metadata> {
  const { propertyId } = await params;
  const listing = await getPublicListingById(propertyId);
  if (!listing) return { title: "Listing not found" };
  return {
    title: listing.title,
    description: listing.description?.slice(0, 160) ?? undefined,
    robots: { index: true, follow: true },
  };
}

export default async function MarketplaceListingPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;
  const listing = await getPublicListingById(propertyId);
  if (!listing) notFound();

  return (
    <div className="space-y-8">
      <Link href="/marketplace" className="text-[13px] text-brand hover:underline">
        ← Back to marketplace
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">{listing.title}</h1>
            <p className="mt-2 text-[13px] text-muted-foreground">
              {TRANSACTION_LABELS[listing.transactionType as keyof typeof TRANSACTION_LABELS]} ·{" "}
              {formatPropertyPrice(listing.price, listing.currency) ?? "Price on request"}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {[listing.neighborhood, listing.city, listing.country].filter(Boolean).join(", ")}
            </p>
          </div>

          {listing.images.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {listing.images.map((img) => (
                <div key={img.id} className="overflow-hidden rounded-lg border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.caption ?? listing.title} className="aspect-[4/3] w-full object-cover" />
                </div>
              ))}
            </div>
          ) : null}

          {listing.description ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Description</h2>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted-foreground">
                {listing.description}
              </p>
            </section>
          ) : null}

          <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
            {listing.bedrooms != null ? (
              <div>
                <dt className="text-muted-foreground">Bedrooms</dt>
                <dd>{listing.bedrooms}</dd>
              </div>
            ) : null}
            {listing.bathrooms ? (
              <div>
                <dt className="text-muted-foreground">Bathrooms</dt>
                <dd>{listing.bathrooms}</dd>
              </div>
            ) : null}
            {listing.sizeSqm ? (
              <div>
                <dt className="text-muted-foreground">Size</dt>
                <dd>{listing.sizeSqm} m²</dd>
              </div>
            ) : null}
          </dl>

          {listing.amenities.length > 0 ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Amenities</h2>
              <ul className="flex flex-wrap gap-2">
                {listing.amenities.map((a) => (
                  <li
                    key={a}
                    className="rounded-full border border-border px-2.5 py-0.5 text-[12px] text-muted-foreground"
                  >
                    {AMENITY_LABELS[a as Amenity] ?? a}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          {listing.agency.showName && listing.agency.name ? (
            <p className="text-[13px] font-medium">{listing.agency.name}</p>
          ) : null}
          {(listing.contactEmail || listing.contactPhone) && (
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 text-[13px]">
              <p className="font-semibold">Contact</p>
              {listing.contactPhone ? (
                <p className="mt-1 text-muted-foreground">{listing.contactPhone}</p>
              ) : null}
              {listing.contactEmail ? (
                <p className="text-muted-foreground">{listing.contactEmail}</p>
              ) : null}
            </div>
          )}
          <MarketplaceInquiryForm propertyId={listing.id} />
        </aside>
      </div>
    </div>
  );
}
