"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { notifyComingSoon } from "@/components/marketplace/listing-coming-soon-control";
import { useMarketplaceListingTransactionType } from "@/components/marketplace/marketplace-accent";
import { MarketplaceModeIcon } from "@/components/marketplace/spatial/marketplace-mode-icon";
import {
  MARKETPLACE_MODE_CHANGED_EVENT,
  readSellIntentFromSession,
  setSellIntentInSession,
  clearSellIntentInSession,
} from "@/lib/marketplace/marketplace-mode";
import { cn } from "@/lib/utils";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

const RENT_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "rent" }))}`;
const SALE_HREF = `/marketplace${marketplaceQueryString(marketplaceListQuerySchema.parse({ transactionType: "sale" }))}`;

function subscribeSellIntent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(MARKETPLACE_MODE_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(MARKETPLACE_MODE_CHANGED_EVENT, onChange);
  };
}

type NavKey = "rent" | "sale" | "auction" | "sell";

type BrowseKey = "rent" | "sale" | "auction";

function resolveBrowseMode(pathname: string, transaction: string | null): BrowseKey {
  if (transaction === "sale") return "sale";
  if (transaction === "rent") return "rent";
  if (pathname.startsWith("/marketplace")) return "rent";
  return "rent";
}

export function MarketplaceModeNav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingTransaction = useMarketplaceListingTransactionType();
  const transaction = searchParams.get("transactionType") ?? listingTransaction;
  const browseMode = resolveBrowseMode(pathname, transaction);
  const sellIntent = useSyncExternalStore(
    subscribeSellIntent,
    readSellIntentFromSession,
    () => false,
  );

  const activeKey: NavKey = sellIntent ? "sell" : browseMode;

  const browseItems: {
    key: BrowseKey;
    label: string;
    href: string;
    toneClass: string;
    activeClass: string;
  }[] = [
    {
      key: "rent",
      label: "Rent",
      href: RENT_HREF,
      toneClass: "marketplace-mode-nav__item--rent",
      activeClass: "marketplace-mode-nav__item--rent-active",
    },
    {
      key: "sale",
      label: "Buy",
      href: SALE_HREF,
      toneClass: "marketplace-mode-nav__item--sale",
      activeClass: "marketplace-mode-nav__item--sale-active",
    },
  ];

  return (
    <nav
      className="marketplace-mode-nav flex max-w-full items-end gap-0.5 overflow-x-auto sm:gap-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Marketplace mode"
    >
      {browseItems.map((mode) => {
        const isActive = activeKey === mode.key;
        return (
          <Link
            key={mode.key}
            href={mode.href}
            className={cn(
              "marketplace-mode-nav__item",
              mode.toneClass,
              isActive && mode.activeClass,
              isActive && "marketplace-mode-nav__item--active",
            )}
            aria-current={isActive ? "page" : undefined}
            onClick={() => {
              clearSellIntentInSession();
            }}
          >
            <span className="marketplace-mode-nav__icon-wrap" aria-hidden>
              <MarketplaceModeIcon variant={mode.key} active={isActive} />
            </span>
            <span className="marketplace-mode-nav__label">{mode.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        aria-disabled="true"
        className={cn(
          "marketplace-mode-nav__item marketplace-mode-nav__item--auction cursor-not-allowed opacity-90",
          activeKey === "auction" && "marketplace-mode-nav__item--auction-active marketplace-mode-nav__item--active",
        )}
        onClick={() => notifyComingSoon()}
      >
        <span className="marketplace-mode-nav__icon-wrap" aria-hidden>
          <MarketplaceModeIcon variant="auction" active={activeKey === "auction"} />
        </span>
        <span className="marketplace-mode-nav__label">Auction</span>
        <span className="marketplace-mode-nav__soon">Soon</span>
      </button>

      <div className="marketplace-mode-nav__sell-group relative">
        <button
          type="button"
          className={cn(
            "marketplace-mode-nav__item marketplace-mode-nav__item--sell",
            activeKey === "sell" && "marketplace-mode-nav__item--sell-active marketplace-mode-nav__item--active",
          )}
          aria-describedby="marketplace-sell-hint"
          onClick={() => {
            setSellIntentInSession();
            router.push("/sign-in");
          }}
        >
          <span className="marketplace-mode-nav__icon-wrap" aria-hidden>
            <MarketplaceModeIcon variant="sell" active={activeKey === "sell"} />
          </span>
          <span className="marketplace-mode-nav__label">Sell</span>
        </button>
        <div
          id="marketplace-sell-hint"
          role="tooltip"
          className="marketplace-mode-nav__sell-hint"
        >
          <p className="text-[11px] leading-snug text-muted-foreground">
            Listings on Shtepit are published by registered agencies on NEXA — not self-serve for
            individuals yet.
          </p>
          <p className="mt-1.5 text-[11px]">
            <Link href="/organizations/new" className="font-semibold text-brand hover:underline">
              Register your agency →
            </Link>
          </p>
        </div>
      </div>
    </nav>
  );
}
