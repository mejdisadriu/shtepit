"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { notifyComingSoon } from "@/components/marketplace/listing-coming-soon-control";
import {
  useMarketplaceBrowseMode,
  useMarketplaceListingTransactionType,
} from "@/components/marketplace/marketplace-accent";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { MarketplaceModeIcon } from "@/components/marketplace/spatial/marketplace-mode-icon";
import {
  clearSellIntentInSession,
  marketplaceHrefForBrowseMode,
  writeBrowseModeToSession,
  type MarketplaceBrowseMode,
} from "@/lib/marketplace/marketplace-mode";
import { cn } from "@/lib/utils";
import { marketplaceListQuerySchema } from "@/lib/validation/marketplace";

type BrowseKey = MarketplaceBrowseMode;

function parseListQueryFromParams(searchParams: URLSearchParams) {
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = marketplaceListQuerySchema.safeParse(raw);
  return parsed.success ? parsed.data : marketplaceListQuerySchema.parse({});
}

export function MarketplaceModeNav({
  variant = "header",
}: {
  variant?: "header" | "hero" | "heroLandscape" | "heroPortal" | "headerBar";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useMarketplaceLocale();
  const listingTransaction = useMarketplaceListingTransactionType();
  const browseMode = useMarketplaceBrowseMode();
  const listQuery =
    pathname === "/marketplace" ? parseListQueryFromParams(searchParams) : undefined;

  const items: {
    key: BrowseKey;
    label: string;
    href?: string;
    modeClass: string;
    onClick?: () => void;
    soon?: boolean;
  }[] = [
    {
      key: "rent",
      label: t.nav.rent,
      href: marketplaceHrefForBrowseMode("rent", listQuery),
      modeClass:
        variant === "heroLandscape"
          ? "shtepit-hero-mode__ctl--rent"
          : variant === "headerBar"
            ? "shtepit-header-mode__ctl--rent"
            : "shtepit-mode-segment__item--rent",
    },
    {
      key: "sale",
      label: t.nav.buy,
      href: marketplaceHrefForBrowseMode("sale", listQuery),
      modeClass:
        variant === "heroLandscape"
          ? "shtepit-hero-mode__ctl--buy"
          : variant === "headerBar"
            ? "shtepit-header-mode__ctl--buy"
            : "shtepit-mode-segment__item--buy",
    },
    {
      key: "auction",
      label: t.nav.auction,
      href: marketplaceHrefForBrowseMode("auction", listQuery),
      modeClass:
        variant === "heroLandscape"
          ? "shtepit-hero-mode__ctl--auction"
          : variant === "headerBar"
            ? "shtepit-header-mode__ctl--auction"
            : "shtepit-mode-segment__item--auction",
      soon: true,
      onClick: () => {
        writeBrowseModeToSession("auction");
        clearSellIntentInSession();
        notifyComingSoon();
        router.push(marketplaceHrefForBrowseMode("auction", listQuery));
      },
    },
  ];

  const isLandscape = variant === "heroLandscape";
  const isPortal = variant === "heroPortal";
  const isHeaderBar = variant === "headerBar";
  const isWarmTextSquare = isHeaderBar || isLandscape;

  return (
    <nav
      className={cn(
        isPortal && "shtepit-hero-portal-tabs",
        isLandscape && "shtepit-hero-mode shtepit-hero-mode--text-only",
        isHeaderBar && "shtepit-header-mode shtepit-header-mode--text-only",
        !isLandscape && !isHeaderBar && !isPortal && "shtepit-mode-segment",
        variant === "hero" && "shtepit-mode-segment--hero",
        variant === "header" && "shtepit-mode-segment--header",
      )}
      aria-label={t.nav.modeAria}
    >
      <div
        className={cn(
          isPortal && "shtepit-hero-portal-tabs__row",
          isLandscape && "shtepit-hero-mode__row",
          isHeaderBar && "shtepit-header-mode__row",
          !isLandscape && !isHeaderBar && !isPortal && "shtepit-mode-segment__row",
        )}
        role="group"
        aria-label={t.nav.modeAria}
      >
        {items.map((mode) => {
          const isActive =
            browseMode === mode.key ||
            (mode.key !== "auction" &&
              listingTransaction === mode.key &&
              !searchParams.get("transactionType"));
          const inner = isPortal ? (
            <>
              {mode.label}
              {mode.soon ? (
                <span className="shtepit-hero-portal-tabs__soon">{t.nav.soon}</span>
              ) : null}
            </>
          ) : isWarmTextSquare ? (
            <>
              <span className="shtepit-mode-cta-led__icon" aria-hidden>
                <MarketplaceModeIcon
                  variant={mode.key === "sale" ? "sale" : mode.key}
                  active={isActive}
                  presentation="heroLandscape"
                  className="size-[1.15rem] shrink-0 text-white drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)]"
                />
              </span>
              <span
                className={cn(
                  isLandscape && "shtepit-hero-mode__label",
                  isHeaderBar && "shtepit-header-mode__label",
                )}
              >
                {mode.label}
              </span>
            </>
          ) : (
            <>
              <span className="shtepit-mode-segment__icon-wrap" aria-hidden>
                <MarketplaceModeIcon
                  variant={mode.key === "sale" ? "sale" : mode.key}
                  active={isActive}
                  presentation="default"
                />
              </span>
              <span className="shtepit-mode-segment__label">{mode.label}</span>
              {mode.soon ? <span className="shtepit-mode-segment__soon">{t.nav.soon}</span> : null}
            </>
          );
          const className = cn(
            isPortal && "shtepit-hero-portal-tabs__item",
            isLandscape && "shtepit-hero-mode__ctl",
            isHeaderBar && "shtepit-header-mode__ctl",
            !isLandscape && !isHeaderBar && !isPortal && "shtepit-mode-segment__item",
            isWarmTextSquare && "shtepit-mode-cta-led",
            !isPortal && mode.modeClass,
            isActive && "is-active",
          );

          const ledLayers = isWarmTextSquare && !isPortal ? (
            <span className="shtepit-mode-cta-led__halo" aria-hidden />
          ) : null;

          if (mode.key === "auction" && mode.onClick) {
            return (
              <button
                key={mode.key}
                type="button"
                className={className}
                aria-pressed={isActive}
                onClick={mode.onClick}
              >
                {ledLayers}
                {inner}
              </button>
            );
          }

          if (mode.href) {
            return (
              <Link
                key={mode.key}
                href={mode.href}
                className={className}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  writeBrowseModeToSession(mode.key);
                  clearSellIntentInSession();
                }}
              >
                {ledLayers}
                {inner}
              </Link>
            );
          }

          return null;
        })}
      </div>
    </nav>
  );
}
