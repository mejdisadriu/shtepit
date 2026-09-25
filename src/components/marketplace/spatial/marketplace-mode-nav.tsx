"use client";

import Link from "next/link";
import { Gavel, Home, KeyRound } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

import { notifyComingSoon } from "@/components/marketplace/listing-coming-soon-control";
import { useMarketplaceListingTransactionType } from "@/components/marketplace/marketplace-accent";
import { cn } from "@/lib/utils";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

const RENT_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`;
const SALE_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "sale" }))}`;

type ModeKey = "rent" | "sale" | "auction";

const MODES: {
  key: ModeKey;
  label: string;
  href?: string;
  icon: typeof Home;
  toneClass: string;
  activeClass: string;
}[] = [
  {
    key: "rent",
    label: "Rent",
    href: RENT_HREF,
    icon: KeyRound,
    toneClass: "marketplace-mode-nav__item--rent",
    activeClass: "marketplace-mode-nav__item--rent-active",
  },
  {
    key: "sale",
    label: "Buy",
    href: SALE_HREF,
    icon: Home,
    toneClass: "marketplace-mode-nav__item--sale",
    activeClass: "marketplace-mode-nav__item--sale-active",
  },
  {
    key: "auction",
    label: "Auction",
    icon: Gavel,
    toneClass: "marketplace-mode-nav__item--auction",
    activeClass: "marketplace-mode-nav__item--auction-active",
  },
];

function resolveActiveMode(pathname: string, transaction: string | null): ModeKey {
  if (pathname.startsWith("/marketplace/") && pathname !== "/marketplace") {
    if (transaction === "sale") return "sale";
    if (transaction === "rent") return "rent";
    return "rent";
  }
  if (pathname === "/marketplace") {
    if (transaction === "sale") return "sale";
    if (transaction === "rent") return "rent";
    return "rent";
  }
  return "rent";
}

export function MarketplaceModeNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const listingTransaction = useMarketplaceListingTransactionType();
  const transaction = searchParams.get("transactionType") ?? listingTransaction;
  const active = resolveActiveMode(pathname, transaction);

  return (
    <nav className="marketplace-mode-nav flex items-center gap-1 sm:gap-1.5" aria-label="Marketplace mode">
      {MODES.map((mode) => {
        const Icon = mode.icon;
        const isActive = active === mode.key;
        const className = cn(
          "marketplace-mode-nav__item",
          mode.toneClass,
          isActive && mode.activeClass,
          isActive && "marketplace-mode-nav__item--active",
        );

        const inner = (
          <>
            <span className="marketplace-mode-nav__icon-wrap" aria-hidden>
              <Icon className="marketplace-mode-nav__icon" strokeWidth={isActive ? 2.35 : 2} />
            </span>
            <span className="marketplace-mode-nav__label">{mode.label}</span>
            {mode.key === "auction" ? (
              <span className="marketplace-mode-nav__soon">Soon</span>
            ) : null}
          </>
        );

        if (mode.href) {
          return (
            <Link
              key={mode.key}
              href={mode.href}
              className={className}
              aria-current={isActive ? "page" : undefined}
            >
              {inner}
            </Link>
          );
        }

        return (
          <button
            key={mode.key}
            type="button"
            className={cn(className, "cursor-not-allowed opacity-90")}
            aria-disabled="true"
            onClick={() => notifyComingSoon()}
          >
            {inner}
          </button>
        );
      })}
    </nav>
  );
}
