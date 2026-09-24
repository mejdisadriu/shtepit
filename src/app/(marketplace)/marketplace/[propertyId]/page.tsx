import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MarketplaceInquiryForm } from "@/components/marketplace/inquiry-form";
import { ListingAmenityTags } from "@/components/marketplace/listing-amenities";
import {
  AgencyTrustCard,
  ListingPriceHeader,
  ListingSpecStrip,
} from "@/components/marketplace/listing-detail-parts";
import { ListingGallery } from "@/components/marketplace/listing-gallery";
import { ListingLocationMap } from "@/components/marketplace/listing-map";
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

  const locationLabel = [listing.neighborhood, listing.city, listing.country].filter(Boolean).join(", ");

  return (
    <div className="space-y-10">
      <nav className="text-[13px] text-muted-foreground">
        <Link href="/marketplace" className="font-medium text-brand hover:underline">
          ← All listings
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div className="space-y-8">
          <ListingGallery images={listing.images} title={listing.title} />

          <ListingPriceHeader listing={listing} />
          <ListingSpecStrip listing={listing} />

          {listing.description ? (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                About this home
              </h2>
              <div className="max-w-prose space-y-4 text-[15px] leading-[1.7] text-foreground/90">
                {listing.description.split(/\n\n+/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>
          ) : null}

          {listing.amenities.length > 0 ? (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                Amenities
              </h2>
              <ListingAmenityTags amenities={listing.amenities} labels={AMENITY_LABELS as Record<string, string>} />
            </section>
          ) : null}

          {listing.latitude && listing.longitude ? (
            <ListingLocationMap
              latitude={listing.latitude}
              longitude={listing.longitude}
              label={locationLabel || "Property location"}
            />
          ) : null}

          <div className="space-y-6 lg:hidden">
            <AgencyTrustCard
              agency={listing.agency}
              contactEmail={listing.contactEmail}
              contactPhone={listing.contactPhone}
            />
            <MarketplaceInquiryForm propertyId={listing.id} variant="marketplace" />
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <AgencyTrustCard
              agency={listing.agency}
              contactEmail={listing.contactEmail}
              contactPhone={listing.contactPhone}
            />
            <MarketplaceInquiryForm propertyId={listing.id} variant="marketplace" />
          </div>
        </aside>
      </div>
    </div>
  );
}
