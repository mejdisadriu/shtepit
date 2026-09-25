"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { notifyComingSoon } from "@/components/marketplace/listing-coming-soon-control";
import { MagneticButton } from "@/components/marketplace/spatial/magnetic-button";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";
import { cn } from "@/lib/utils";

const RENT_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`;
const SALE_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "sale" }))}`;

function AuctionNavTab() {
  return (
    <button
      type="button"
      aria-disabled="true"
      className={cn(
        "spatial-nav-link inline-flex cursor-not-allowed items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-muted-foreground opacity-55",
      )}
      onClick={() => notifyComingSoon()}
    >
      Auction
      <span className="rounded-full border border-[color-mix(in_srgb,var(--auction-accent)_40%,var(--border))] bg-[var(--auction-accent-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--auction-accent-foreground)]">
        Coming soon
      </span>
    </button>
  );
}

export function MarketplaceSiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const transaction = searchParams.get("transactionType");
  const onRent = pathname === "/marketplace" && transaction === "rent";
  const onSale = pathname === "/marketplace" && transaction === "sale";

  return (
    <header className={`spatial-site-header sticky top-0 z-40${scrolled ? " spatial-site-header--scrolled" : ""}`}>
      <div className="spatial-site-header__float liquid-glass-material-smoked mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6 sm:gap-8">
          <ShtepitWordmark />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Marketplace">
            <Link
              href={RENT_HREF}
              className={cn(
                "spatial-nav-link rounded-full px-3.5 py-2 text-[13px] font-medium transition",
                onRent ? "spatial-nav-link--active text-foreground" : "text-muted-foreground",
              )}
            >
              Rent
            </Link>
            <Link
              href={SALE_HREF}
              className={cn(
                "spatial-nav-link rounded-full px-3.5 py-2 text-[13px] font-medium transition",
                onSale ? "spatial-nav-link--active text-foreground" : "text-muted-foreground",
              )}
            >
              Buy
            </Link>
            <AuctionNavTab />
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <MarketplaceThemeToggle />
          <MagneticButton
            type="button"
            className="brand-glow-button h-9 rounded-full bg-brand px-3 text-[12px] font-semibold text-brand-foreground hover:bg-brand-hover sm:px-4 sm:text-[13px]"
            onClick={() => router.push("/sign-in")}
          >
            Agency sign in
          </MagneticButton>
        </div>
      </div>
    </header>
  );
}
