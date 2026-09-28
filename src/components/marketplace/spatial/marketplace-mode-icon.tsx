import { Gavel, Hammer, Home, KeyRound, type LucideProps } from "lucide-react";

import { cn } from "@/lib/utils";

type ModeIconVariant = "rent" | "sale" | "auction" | "sell";

export function MarketplaceModeIcon({
  variant,
  className,
  active = false,
  presentation = "default",
  ...props
}: {
  variant: ModeIconVariant;
  active?: boolean;
  presentation?: "default" | "heroLandscape";
} & LucideProps) {
  const stroke = active ? 2.35 : 2.1;
  const iconClass = cn("shtepit-mode-segment__icon-svg", className);

  if (presentation === "heroLandscape") {
    const heroStroke = active ? 2.3 : 2.05;
    if (variant === "auction") {
      return <Gavel className={iconClass} strokeWidth={heroStroke} {...props} />;
    }
    if (variant === "rent") {
      return <Home className={iconClass} strokeWidth={heroStroke} {...props} />;
    }
    if (variant === "sale" || variant === "sell") {
      return <Home className={iconClass} strokeWidth={heroStroke} {...props} />;
    }
  }

  if (variant === "auction") {
    return <Gavel className={iconClass} strokeWidth={stroke} {...props} />;
  }

  if (variant === "sell") {
    return <Home className={iconClass} strokeWidth={stroke} {...props} />;
  }

  if (variant === "rent") {
    return <KeyRound className={iconClass} strokeWidth={stroke} {...props} />;
  }

  return <Home className={iconClass} strokeWidth={stroke} {...props} />;
}
