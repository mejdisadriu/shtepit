import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingContactCard } from "@/components/marketplace/listing-contact-card";
import { MarketplaceListingAccent } from "@/components/marketplace/marketplace-accent";
import { ListingOwnerBar } from "@/components/marketplace/listing-owner-bar";
import { ListingDetailContinuity } from "@/components/marketplace/spatial/listing-detail-continuity";
import { ListingDescription } from "@/components/marketplace/listing-description";
import { ListingDetailHeader } from "@/components/marketplace/listing-detail-header";
import { ListingDetailSpecRow } from "@/components/marketplace/listing-detail-spec-row";
import { ListingFeaturesGrid } from "@/components/marketplace/listing-features-grid";
import { ListingAmenityTags } from "@/components/marketplace/listing-amenities";
import { ListingGallerySection } from "@/components/marketplace/listing-gallery-section";
import { ListingLocationMap } from "@/components/marketplace/listing-map";
import { ListingSectionDivider } from "@/components/marketplace/listing-section-divider";
import { ListingReviewsSection } from "@/components/marketplace/listing-reviews-section";
import { ListingPriceHistorySection } from "@/components/marketplace/listing-price-history";
import { AddToCompareButton } from "@/components/marketplace/compare-listings-client";
import { ListingRecentlyViewedTracker } from "@/components/marketplace/listing-recently-viewed-tracker";
import { ListingSimilarSection } from "@/components/marketplace/listing-similar-section";
import { formatListingUpdatedLine } from "@/lib/marketplace/listing-detail";
import { getPublicListingById, getSimilarPublicListings } from "@/lib/marketplace/queries";
import { getPublicPriceHistoryForListing } from "@/lib/marketplace/public-price-history";
import { getDb } from "@/lib/db/client";
import { loadPublicListingReviewsForPage } from "@/lib/reviews/queries";
import { AMENITY_LABELS } from "@/lib/properties/domain";
import { env } from "@/lib/config/env";
import { marketplaceSchemaPageGuard } from "@/lib/marketplace/schema-page-guard";
import { buildListingWhatsAppHrefForListing } from "@/lib/marketplace/whatsapp-inquiry";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}): Promise<Metadata> {
  const blocked = await marketplaceSchemaPageGuard();
  if (blocked) return { title: "Listing unavailable" };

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
  const blocked = await marketplaceSchemaPageGuard();
  if (blocked) return blocked;

  const { propertyId } = await params;
  const listing = await getPublicListingById(propertyId);
  if (!listing) notFound();

  const similar = await getSimilarPublicListings(propertyId, 6);

  const db = getDb();
  const [{ summary: reviewSummary, reviews: reviewPage }, priceHistory] = await Promise.all([
    loadPublicListingReviewsForPage(propertyId, db, { limit: 8 }),
    getPublicPriceHistoryForListing(listing.organizationId, propertyId),
  ]);

  const hasMap = Boolean(listing.latitude && listing.longitude);
  const locationLabel = [
    listing.neighborhood,
    listing.city,
    listing.country?.trim() ? listing.country : null,
  ]
    .filter(Boolean)
    .join(", ");
  const updatedLine = formatListingUpdatedLine(listing);
  const whatsappHref = buildListingWhatsAppHrefForListing(listing, env().APP_URL);

  return (
    <ListingDetailContinuity listingId={listing.id}>
    <ListingRecentlyViewedTracker propertyId={listing.id} />
    <MarketplaceListingAccent transactionType={listing.transactionType} />
    <div className="pb-4 listing-detail-stage">
      <nav className="mb-5 text-[13px] text-muted-foreground">
        <Link href="/" className="font-medium text-brand hover:underline">
          ← All listings
        </Link>
      </nav>

      <ListingOwnerBar
        propertyId={listing.id}
        organizationId={listing.organizationId}
        createdById={listing.createdById}
      />

      <ListingGallerySection images={listing.images} title={listing.title} propertyId={listing.id} />

      <ListingDetailHeader listing={listing} hasMap={hasMap} whatsappHref={whatsappHref} />
      <div className="mt-2">
        <AddToCompareButton propertyId={listing.id} />
      </div>
      <ListingDetailSpecRow listing={listing} />

      <div className="mt-8 lg:hidden">
        <ListingContactCard listing={listing} showReportBelow />
      </div>

      <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
        <div className="space-y-8">
          {updatedLine ? (
            <>
              <ListingSectionDivider />
              <p className="text-[13px] text-muted-foreground">Listing updated on {updatedLine}</p>
              <ListingSectionDivider />
            </>
          ) : null}

          {listing.description?.trim() ? (
            <ListingDescription description={listing.description.trim()} />
          ) : null}

          {listing.description?.trim() ? <ListingSectionDivider /> : null}

          <ListingFeaturesGrid listing={listing} />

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

          {priceHistory.length > 0 ? (
            <>
              <ListingSectionDivider />
              <ListingPriceHistorySection entries={priceHistory} currency={listing.currency} />
            </>
          ) : null}

          {hasMap ? (
            <ListingLocationMap
              latitude={listing.latitude!}
              longitude={listing.longitude!}
              label={locationLabel || "Property location"}
              price={listing.price}
              currency={listing.currency}
              coverUrl={listing.images[0]?.url ?? null}
              title={listing.title}
              propertyId={listing.id}
            />
          ) : null}

          <ListingSectionDivider />
          <ListingReviewsSection summary={reviewSummary} reviews={reviewPage.items} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <ListingContactCard listing={listing} showReportBelow />
          </div>
        </aside>
      </div>

      <div className="mt-12">
        <ListingSimilarSection items={similar} />
      </div>
    </div>
    </ListingDetailContinuity>
  );
}
