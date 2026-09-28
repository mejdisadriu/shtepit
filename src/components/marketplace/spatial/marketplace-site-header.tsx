"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  MarketplaceHeaderAskAiSearch,
  MarketplaceHeaderLocationDock,
} from "@/components/marketplace/marketplace-header-search";
import { MarketplaceHeaderAuth } from "@/components/marketplace/marketplace-header-auth";
import { MarketplaceAddPropertyButton } from "@/components/marketplace/marketplace-add-property-chip";
import { MarketplaceFavoritesNavLink } from "@/components/marketplace/marketplace-favorites-nav-link";
import { MarketplaceModeNav } from "@/components/marketplace/spatial/marketplace-mode-nav";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";

export function MarketplaceSiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const overHero = pathname === "/marketplace";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`shtepit-site-header shtepit-site-header--slim sticky top-0 z-40 w-full${scrolled ? " shtepit-site-header--scrolled" : ""}${overHero ? " shtepit-site-header--over-hero" : ""}`}
    >
      <div className="shtepit-site-header__plate w-full max-w-none">
        <div className="shtepit-site-header__theme-corner">
          <MarketplaceThemeToggle />
        </div>

        {/* Mobile: compact strip (no hamburger — search is in hero) */}
        <div className="shtepit-site-header__mobile-compact md:hidden">
          <div className="shtepit-site-header__modes shtepit-site-header__modes--mobile-scroll">
            <MarketplaceModeNav variant="headerBar" />
          </div>
          <div className="shtepit-header-control-ring shtepit-site-header__actions shtepit-site-header__actions--mobile-inline">
            <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
            <MarketplaceAddPropertyButton variant="header" />
            <MarketplaceHeaderAuth />
          </div>
        </div>

        {/* Desktop / tablet */}
        <div className="shtepit-site-header__desktop hidden md:flex md:flex-col">
          <div className="shtepit-site-header__row shtepit-site-header__row--location">
            <MarketplaceHeaderLocationDock className="shtepit-header-location-dock--white shtepit-site-header__location-dock--center shtepit-header-location-dock--slim" />
          </div>
          <div className="shtepit-site-header__row shtepit-site-header__row--nav shtepit-site-header__row--nav-only">
            <div className="shtepit-site-header__modes">
              <MarketplaceModeNav variant="headerBar" />
            </div>
            <div className="shtepit-site-header__nav-center">
              <MarketplaceHeaderAskAiSearch compact className="shtepit-header-ask-ai-search--header-mini" />
            </div>
            <div className="shtepit-header-control-ring shtepit-site-header__actions">
              <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
              <MarketplaceAddPropertyButton variant="header" />
              <MarketplaceHeaderAuth />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
