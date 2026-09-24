import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingContactCard } from "@/components/marketplace/listing-contact-card";
import { ListingDescription } from "@/components/marketplace/listing-description";
import { ListingDetailHeader } from "@/components/marketplace/listing-detail-header";
import { ListingDetailSpecRow } from "@/components/marketplace/listing-detail-spec-row";
import { ListingFeaturesGrid } from "@/components/marketplace/listing-features-grid";
import { ListingAmenityTags } from "@/components/marketplace/listing-amenities";
import { ListingGallery } from "@/components/marketplace/listing-gallery";
import { ListingLocationMap } from "@/components/marketplace/listing-map";
import { formatListingUpdatedLine } from "@/lib/marketplace/listing-detail";
import { getPublicListingById } from "@/lib/marketplace/queries";
import { AMENITY_LABELS } from "@/lib/properties/domain";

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

  const hasMap = Boolean(listing.latitude && listing.longitude);
  const locationLabel = [
    listing.neighborhood,
    listing.city,
    listing.country?.trim() ? listing.country : null,
  ]
    .filter(Boolean)
    .join(", ");
  const updatedLine = formatListingUpdatedLine(listing);

  return (
    <div className="space-y-8 pb-4">
      <nav className="text-[13px] text-muted-foreground">
        <Link href="/marketplace" className="font-medium text-brand hover:underline">
          ← All listings
        </Link>
      </nav>

      <ListingGallery images={listing.images} title={listing.title} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
        <div className="space-y-10">
          <ListingDetailHeader listing={listing} hasMap={hasMap} />
          <ListingDetailSpecRow listing={listing} />

          <div className="lg:hidden">
            <ListingContactCard listing={listing} />
          </div>

          <ListingFeaturesGrid listing={listing} />

          {listing.description?.trim() ? (
            <ListingDescription description={listing.description.trim()} />
          ) : null}

          {listing.amenities.length > 0 ? (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                Amenities
              </h2>
              <ListingAmenityTags
                amenities={listing.amenities}
                labels={AMENITY_LABELS as Record<string, string>}
              />
            </section>
          ) : null}

          {hasMap ? (
            <ListingLocationMap
              latitude={listing.latitude!}
              longitude={listing.longitude!}
              label={locationLabel || "Property location"}
            />
          ) : null}

          {updatedLine ? (
            <p className="text-[13px] text-muted-foreground">Listing updated on {updatedLine}</p>
          ) : null}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <ListingContactCard listing={listing} />
          </div>
        </aside>
      </div>
    </div>
  );
}
