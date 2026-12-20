import type { Metadata } from "next";

import { MarketplaceFavoritesPage } from "@/components/marketplace/marketplace-favorites-page";

export const metadata: Metadata = {
  title: "Favorites",
  robots: { index: false, follow: false },
};

export default function MarketplaceFavoritesRoute() {
  return <MarketplaceFavoritesPage />;
}
