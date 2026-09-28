"use client";

import { Menu, X } from "lucide-react";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const overHero = pathname === "/marketplace";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header
      className={`shtepit-site-header sticky top-0 z-40 w-full${scrolled ? " shtepit-site-header--scrolled" : ""}${overHero ? " shtepit-site-header--over-hero" : ""}${menuOpen ? " shtepit-site-header--menu-open" : ""}`}
    >
      <div className="shtepit-site-header__plate w-full max-w-none">
        <div className="shtepit-site-header__theme-corner">
          <MarketplaceThemeToggle />
        </div>

        {/* Mobile: menu (search lives in hero) */}
        <div className="shtepit-site-header__mobile-bar md:hidden">
          <button
            type="button"
            className="shtepit-site-header__menu-btn"
            aria-expanded={menuOpen}
            aria-controls="shtepit-site-header-mobile-panel"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>

        {menuOpen ? (
          <div
            id="shtepit-site-header-mobile-panel"
            className="shtepit-site-header__mobile-panel md:hidden"
          >
            <div className="shtepit-site-header__modes">
              <MarketplaceModeNav variant="headerBar" />
            </div>
            <MarketplaceHeaderLocationDock className="shtepit-header-location-dock--white shtepit-site-header__location-dock" />
            <MarketplaceHeaderAskAiSearch className="shtepit-header-ask-ai-search--header-center" />
            <div className="shtepit-header-control-ring shtepit-site-header__actions shtepit-site-header__actions--mobile">
              <MarketplaceFavoritesNavLink className="shtepit-favorites-nav--header" />
              <MarketplaceAddPropertyButton variant="header" />
              <MarketplaceHeaderAuth />
            </div>
          </div>
        ) : null}

        {/* Desktop / tablet */}
        <div className="shtepit-site-header__desktop hidden md:flex md:flex-col">
          <div className="shtepit-site-header__row shtepit-site-header__row--location">
            <MarketplaceHeaderLocationDock className="shtepit-header-location-dock--white shtepit-site-header__location-dock--center" />
          </div>
          <div className="shtepit-site-header__row shtepit-site-header__row--nav shtepit-site-header__row--nav-only">
            <div className="shtepit-site-header__modes">
              <MarketplaceModeNav variant="headerBar" />
            </div>
            <div className="shtepit-site-header__nav-center">
              <MarketplaceHeaderAskAiSearch className="shtepit-header-ask-ai-search--header-center" />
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
