"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { MarketplaceHeaderLocationDock } from "@/components/marketplace/marketplace-header-search";
import { MarketplaceHeaderAuth } from "@/components/marketplace/marketplace-header-auth";
import { MarketplaceFavoritesNavLink } from "@/components/marketplace/marketplace-favorites-nav-link";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";

export function MarketplaceSiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const onMarketplaceHome = pathname === "/marketplace";
  const overHero = onMarketplaceHome;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (onMarketplaceHome) {
    return (
      <header
        className={`shtepit-site-header shtepit-site-header--minimal sticky top-0 z-40 w-full${scrolled ? " shtepit-site-header--scrolled" : ""}${overHero ? " shtepit-site-header--over-hero" : ""}`}
      >
        <div className="shtepit-site-header__plate shtepit-site-header__plate--minimal w-full max-w-none">
          <div className="shtepit-site-header__minimal-spacer" aria-hidden />
          <div className="shtepit-site-header__minimal-actions">
            <MarketplaceThemeToggle />
            <MarketplaceHeaderAuth />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header
      className={`shtepit-site-header shtepit-site-header--slim sticky top-0 z-40 w-full${scrolled ? " shtepit-site-header--scrolled" : ""}`}
    >
      <div className="shtepit-site-header__plate w-full max-w-none">
        <div className="shtepit-site-header__theme-corner">
          <MarketplaceThemeToggle />
        </div>
        <div className="shtepit-site-header__row shtepit-site-header__row--inner">
          <Link href="/marketplace" className="shtepit-site-header__inner-mark hidden shrink-0 sm:inline-flex">
            <ShtepitWordmark variant="compact" />
          </Link>
          <MarketplaceHeaderLocationDock className="shtepit-header-location-dock--white shtepit-header-location-dock--slim shtepit-site-header__inner-search" />
          <div className="shtepit-site-header__inner-actions">
            <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
            <MarketplaceHeaderAuth />
          </div>
        </div>
      </div>
    </header>
  );
}
