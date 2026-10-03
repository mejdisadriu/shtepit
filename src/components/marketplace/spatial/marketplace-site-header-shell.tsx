import { getMarketplaceSessionContext } from "@/lib/marketplace/marketplace-session-context";

import { MarketplaceSiteHeader } from "./marketplace-site-header";

export async function MarketplaceSiteHeaderShell() {
  const session = await getMarketplaceSessionContext();
  return <MarketplaceSiteHeader session={session} />;
}
