"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { navigateToAddProperty } from "@/lib/marketplace/add-property-flow";
import { cn } from "@/lib/utils";

type Variant = "header" | "dock";

export function MarketplaceAddPropertyButton({
  variant = "header",
  className,
  showLabel = true,
}: {
  variant?: Variant;
  className?: string;
  showLabel?: boolean;
}) {
  const router = useRouter();
  const { t } = useMarketplaceLocale();

  return (
    <button
      type="button"
      className={cn(
        "shtepit-add-property-cta",
        variant === "header" && "shtepit-add-property-cta--header",
        variant === "dock" && "shtepit-add-property-cta--dock",
        !showLabel && "shtepit-add-property-cta--icon-only",
        className,
      )}
      aria-label={t.addProperty.aria}
      onClick={() => navigateToAddProperty(router)}
    >
      <span className="shtepit-add-property-cta__plus" aria-hidden>
        <Plus className="shtepit-add-property-cta__plus-icon" strokeWidth={2.75} />
      </span>
      {showLabel ? (
        <span className="shtepit-add-property-cta__label">
          {variant === "header" ? t.addProperty.headerLabel : t.addProperty.label}
        </span>
      ) : null}
    </button>
  );
}

/** @deprecated Use MarketplaceAddPropertyButton */
export function MarketplaceAddPropertyChip(props: { className?: string }) {
  return <MarketplaceAddPropertyButton variant="header" className={props.className} />;
}

/** @deprecated Use MarketplaceAddPropertyButton variant="dock" via floating actions */
export function MarketplaceAddPropertyFab() {
  return <MarketplaceAddPropertyButton variant="dock" />;
}
