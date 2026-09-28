"use client";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { WhatsAppLogo } from "@/components/marketplace/whatsapp-logo";
import { cn } from "@/lib/utils";

export const listingWhatsAppPillClass = "shtepit-listing-whatsapp-pill";

export function ListingWhatsAppPill({
  href,
  className,
  compact,
  size = "default",
}: {
  href: string;
  className?: string;
  /** Smaller inline pill */
  compact?: boolean;
  /** Under-photo bar on listing cards */
  size?: "default" | "card";
}) {
  const { t } = useMarketplaceLocale();
  const cardBar = size === "card";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        listingWhatsAppPillClass,
        cardBar && "shtepit-listing-whatsapp-pill--card",
        !cardBar && compact && "h-9 px-3 text-[12px] gap-2",
        className,
      )}
      data-no-listing-nav
      onClick={(event) => event.stopPropagation()}
    >
      <WhatsAppLogo
        className={cn(
          "shtepit-listing-whatsapp-pill__logo shrink-0",
          compact && "shtepit-listing-whatsapp-pill__logo--compact",
        )}
      />
      {t.contact.whatsappAsk}
    </a>
  );
}
