import type { ReactNode } from "react";

import { MarketplaceSchemaNotReady } from "@/components/marketplace/marketplace-schema-not-ready";
import { loadMarketplaceSchemaReadiness } from "@/lib/diagnostics/load-marketplace-schema-readiness";

/**
 * Returns a blocking UI when marketplace migrations 0020/0021 are not applied.
 * Use at the top of pages that select full `properties` rows.
 */
export async function marketplaceSchemaPageGuard(): Promise<ReactNode | null> {
  const report = await loadMarketplaceSchemaReadiness();
  if (report && !report.marketplaceReady) {
    return <MarketplaceSchemaNotReady report={report} />;
  }
  return null;
}