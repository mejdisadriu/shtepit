"use client";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";

export function MarketplaceTranslatableFooterLine() {
  const { t } = useMarketplaceLocale();
  return <p className="text-[13px] text-muted-foreground">{t.footer.listings}</p>;
}
