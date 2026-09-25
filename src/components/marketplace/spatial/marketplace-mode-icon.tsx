import { DollarSign, Gavel, Home, HousePlus, KeyRound, type LucideProps } from "lucide-react";

import { cn } from "@/lib/utils";

type ModeIconVariant = "rent" | "sale" | "auction" | "sell";

export function MarketplaceModeIcon({
  variant,
  className,
  active = false,
  ...props
}: { variant: ModeIconVariant; active?: boolean } & LucideProps) {
  const stroke = active ? 2.35 : 2;

  if (variant === "auction") {
    return <Gavel className={cn("marketplace-mode-nav__icon", className)} strokeWidth={stroke} {...props} />;
  }

  if (variant === "sell") {
    return (
      <HousePlus className={cn("marketplace-mode-nav__icon", className)} strokeWidth={stroke} {...props} />
    );
  }

  const Badge = variant === "rent" ? KeyRound : DollarSign;

  return (
    <span className={cn("relative inline-flex size-[1.15rem] items-center justify-center", className)}>
      <Home className="size-[1.15rem]" strokeWidth={stroke} {...props} />
      <Badge
        className="absolute -bottom-0.5 -right-1 size-[0.62rem]"
        strokeWidth={2.4}
        aria-hidden
      />
    </span>
  );
}
