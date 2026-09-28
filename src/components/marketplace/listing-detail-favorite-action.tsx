"use client";

import { MarketplaceFavoriteControl } from "@/components/marketplace/marketplace-favorite-control";

export function ListingDetailFavoriteAction({ listingId }: { listingId: string }) {
  return (
    <MarketplaceFavoriteControl listingId={listingId} variant="pill" className="shrink-0" />
  );
}
