import Link from "next/link";
import { MapPin } from "lucide-react";

import { ListingShareButton } from "@/components/marketplace/listing-share";
import type { PublicListingDetail } from "@/lib/marketplace/queries";
import { formatListingLocation } from "@/lib/marketplace/listing-detail";
import {
  formatPropertyPrice,
  TRANSACTION_LABELS,
  type TransactionType,
} from "@/lib/properties/domain";

export function ListingDetailHeader({
  listing,
  hasMap,
}: {
  listing: PublicListingDetail;
  hasMap: boolean;
}) {
  const price = formatPropertyPrice(listing.price, listing.currency) ?? "Price on request";
  const transaction = TRANSACTION_LABELS[listing.transactionType as TransactionType] ?? listing.transactionType;
  const location = formatListingLocation(listing);

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-[12px] font-semibold text-brand">
          {transaction}
        </span>
        <ListingShareButton title={listing.title} />
      </div>

      <p className="font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-brand sm:text-[2.75rem]">
        {price}
      </p>

      <div className="space-y-2">
        <h1 className="text-balance text-xl font-semibold leading-snug text-foreground sm:text-2xl">
          {listing.title}
        </h1>
        {location ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-brand" aria-hidden />
            {hasMap ? (
              <Link href="#listing-location" className="hover:text-foreground hover:underline">
                {location}
              </Link>
            ) : (
              <span>{location}</span>
            )}
          </p>
        ) : null}
      </div>
    </header>
  );
}
