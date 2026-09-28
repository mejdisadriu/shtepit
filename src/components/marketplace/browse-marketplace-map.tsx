"use client";

import dynamic from "next/dynamic";

import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

const MarketplaceMapInner = dynamic(
  () =>
    import("./browse-marketplace-map/marketplace-map-inner").then(
      (m) => m.MarketplaceMapInner,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="shtepit-browse-map shtepit-browse-map--loading flex min-h-[min(70vh,520px)] items-center justify-center rounded-2xl border border-border bg-muted/30 text-[14px] text-muted-foreground"
        role="status"
      >
        Loading map…
      </div>
    ),
  },
);

export function BrowseMarketplaceMap({ query }: { query: MarketplaceListQuery }) {
  return <MarketplaceMapInner query={query} />;
}
