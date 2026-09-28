"use client";

import Link from "next/link";

import { ListingPrice } from "@/components/marketplace/listing-price";
import { ListingLocationPill } from "@/components/marketplace/listing-location-pill";
import { ListingWhatsAppPill } from "@/components/marketplace/listing-whatsapp-pill";
import { ListingDetailFavoriteAction } from "@/components/marketplace/listing-detail-favorite-action";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import type { PublicListingDetail } from "@/lib/marketplace/queries";
import { formatPropertyPrice } from "@/lib/properties/domain";

function listingLocationLine(listing: PublicListingDetail): string {
  return [listing.neighborhood, listing.city, listing.country?.trim() || null]
    .filter(Boolean)
    .join(", ");
}

export function ListingDetailHeader({
  listing,
  hasMap,
  whatsappHref,
}: {
  listing: PublicListingDetail;
  hasMap: boolean;
  whatsappHref: string | null;
}) {
  const { t } = useMarketplaceLocale();
  const price = formatPropertyPrice(listing.price, listing.currency) ?? "Price on request";
  const location = listingLocationLine(listing);
  const isAgency = Boolean(listing.agency.showName && listing.agency.name?.trim());
  const publisherLabel = isAgency ? t.listingDetail.agencyLabel : t.listingDetail.privateLabel;
  const publisherName = isAgency ? listing.agency.name!.trim() : t.listingDetail.privateMember;

  return (
    <header className="listing-detail-header mt-8 space-y-4">
      <div className="listing-detail-publisher">
        <span className="listing-detail-publisher__label">{publisherLabel}</span>
        <span className="listing-detail-publisher__name">{publisherName}</span>
      </div>

      <ListingPrice detail className="listing-detail-price-hero tabular-nums">
        {price}
      </ListingPrice>

      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <h1 className="shtepit-type-listing-title min-w-0 flex-1 font-display text-balance">
          {listing.title}
        </h1>
        <div className="listing-detail-header__actions flex shrink-0 flex-col items-end gap-2">
          {whatsappHref ? <ListingWhatsAppPill href={whatsappHref} /> : null}
          <ListingDetailFavoriteAction listingId={listing.id} />
        </div>
      </div>

      {location ? (
        hasMap ? (
          <Link href="#listing-location" className="inline-flex max-w-full">
            <ListingLocationPill location={location} />
          </Link>
        ) : (
          <ListingLocationPill location={location} />
        )
      ) : null}
    </header>
  );
}
