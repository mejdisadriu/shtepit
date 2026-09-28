"use client";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { WhatsAppLogo } from "@/components/marketplace/whatsapp-logo";
import { cn } from "@/lib/utils";

export function ListingWhatsAppIconButton({
  href,
  className,
  size = "md",
}: {
  href: string;
  className?: string;
  size?: "sm" | "md" | "detail";
}) {
  const { t } = useMarketplaceLocale();

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "shtepit-whatsapp-icon-btn",
        size === "sm" && "shtepit-whatsapp-icon-btn--sm",
        size === "detail" && "shtepit-whatsapp-icon-btn--detail",
        className,
      )}
      data-no-listing-nav
      aria-label={t.contact.whatsappAsk}
      title={t.contact.whatsappAsk}
      onClick={(event) => event.stopPropagation()}
    >
      <WhatsAppLogo className="shtepit-whatsapp-icon-btn__logo" aria-hidden />
    </a>
  );
}
