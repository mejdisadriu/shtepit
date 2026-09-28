"use client";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { WhatsAppLogo } from "@/components/marketplace/whatsapp-logo";
import { cn } from "@/lib/utils";

export function ListingWhatsAppChatButton({
  href,
  variant = "default",
}: {
  href: string;
  variant?: "default" | "hero" | "header";
}) {
  const { t } = useMarketplaceLocale();
  const showHint = variant !== "header";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "shtepit-whatsapp-cta",
        variant === "hero" && "shtepit-whatsapp-cta--hero",
        variant === "header" && "shtepit-whatsapp-cta--header",
      )}
      data-no-listing-nav
    >
      <span className="shtepit-whatsapp-cta__icon-wrap" aria-hidden>
        <WhatsAppLogo className="shtepit-whatsapp-cta__icon" />
      </span>
      <span className="shtepit-whatsapp-cta__text">
        <span className="shtepit-whatsapp-cta__label">
          {variant === "header" ? t.contact.whatsappAsk : t.contact.whatsappChat}
        </span>
        {showHint ? (
          <span className="shtepit-whatsapp-cta__hint">{t.contact.whatsappHint}</span>
        ) : null}
      </span>
    </a>
  );
}
