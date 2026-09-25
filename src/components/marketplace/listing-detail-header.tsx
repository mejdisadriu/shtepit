import Link from "next/link";
import { MapPin } from "lucide-react";

import type { PublicListingDetail } from "@/lib/marketplace/queries";
import { formatPropertyPrice } from "@/lib/properties/domain";

function listingSubline(listing: PublicListingDetail): string {
  return [listing.neighborhood, listing.city].filter(Boolean).join(", ");
}

export function ListingDetailHeader({
  listing,
  hasMap,
}: {
  listing: PublicListingDetail;
  hasMap: boolean;
}) {
  const price = formatPropertyPrice(listing.price, listing.currency) ?? "Price on request";
  const subline = listingSubline(listing);

  return (
    <header className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="min-w-0 flex-1 space-y-2">
        <h1 className="font-display text-balance text-[1.35rem] font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-[1.65rem]">
          {listing.title}
        </h1>
        {subline ? (
          <p className="spatial-type-location flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-brand" aria-hidden />
            {hasMap ? (
              <Link href="#listing-location" className="hover:text-foreground hover:underline">
                {subline}
              </Link>
            ) : (
              <span>{subline}</span>
            )}
          </p>
        ) : null}
      </div>
      <p className="spatial-detail-price spatial-type-price font-display shrink-0 text-[2rem] font-semibold leading-none tracking-[-0.03em] text-brand sm:text-[2.35rem]">
        {price}
      </p>
    </header>
  );
}
