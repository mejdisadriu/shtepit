"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  MarketplaceHeaderAskAiSearch,
  MarketplaceHeaderLocationDock,
} from "@/components/marketplace/marketplace-header-search";
import { MarketplaceHeaderAuth } from "@/components/marketplace/marketplace-header-auth";
import type { MarketplaceSessionContext } from "@/lib/marketplace/marketplace-session-context";
import { MarketplaceAddPropertyButton } from "@/components/marketplace/marketplace-add-property-chip";
import { MarketplaceFavoritesNavLink } from "@/components/marketplace/marketplace-favorites-nav-link";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";

export function MarketplaceSiteHeader({
  session,
}: {
  session: MarketplaceSessionContext | null;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const overHero = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`shtepit-site-header shtepit-site-header--slim shtepit-site-header--liquid sticky top-0 z-40 w-full${scrolled ? " shtepit-site-header--scrolled" : ""}${overHero ? " shtepit-site-header--over-hero" : ""}`}
    >
      <div className="shtepit-site-header__plate shtepit-site-header__plate--liquid w-full max-w-none">
        <div className="shtepit-site-header__theme-corner">
          <MarketplaceThemeToggle />
        </div>

        <div className="shtepit-site-header__row shtepit-site-header__row--location">
          <MarketplaceHeaderLocationDock className="shtepit-header-location-dock--white shtepit-site-header__location-dock--center shtepit-header-location-dock--slim" />
        </div>

        <div className="shtepit-site-header__row shtepit-site-header__row--nav shtepit-site-header__row--nav-only shtepit-site-header__row--liquid-bar">
          <div className="shtepit-site-header__liquid-ask">
            <MarketplaceHeaderAskAiSearch
              compact
              className="shtepit-header-ask-ai-search--liquid-mini"
            />
          </div>
          <div className="shtepit-header-control-ring shtepit-site-header__actions shtepit-site-header__actions--liquid">
            <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
            <MarketplaceAddPropertyButton variant="header" />
            <MarketplaceHeaderAuth session={session} />
          </div>
        </div>
      </div>
    </header>
  );
}
