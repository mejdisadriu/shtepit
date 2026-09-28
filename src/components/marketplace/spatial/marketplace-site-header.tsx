"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  MarketplaceHeaderAskAiSearch,
  MarketplaceHeaderLocationSearch,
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
      className={`shtepit-site-header sticky top-0 z-40 px-2 pt-3 sm:px-4 sm:pt-4 lg:px-5${scrolled ? " shtepit-site-header--scrolled" : ""}${overHero ? " shtepit-site-header--over-hero" : ""}`}
    >
      <div className="shtepit-site-header__plate mx-auto w-full max-w-[min(96rem,calc(100vw-0.5rem))]">
        <div className="shtepit-site-header__theme-corner">
          <MarketplaceThemeToggle />
        </div>

        <div className="shtepit-site-header__row shtepit-site-header__row--search">
          <MarketplaceHeaderLocationSearch className="shtepit-site-header__location-only" />
        </div>

        <div className="shtepit-site-header__row shtepit-site-header__row--nav">
          <div className="shtepit-site-header__modes">
            <MarketplaceModeNav variant="headerBar" />
          </div>
          <div className="shtepit-site-header__nav-center">
            <MarketplaceHeaderAskAiSearch />
          </div>
          <div className="shtepit-header-control-ring shtepit-site-header__actions">
            <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
            <MarketplaceAddPropertyButton variant="header" />
            <MarketplaceHeaderAuth />
          </div>
        </div>
      </div>
    </header>
  );
}
