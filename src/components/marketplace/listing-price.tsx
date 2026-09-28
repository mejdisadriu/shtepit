import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ListingPrice({
  children,
  className,
  detail = false,
}: {
  children: ReactNode;
  className?: string;
  detail?: boolean;
}) {
  return (
    <p
      className={cn(
        "shtepit-listing-price",
        detail && "shtepit-listing-price--detail",
        className,
      )}
    >
      <span className="shtepit-listing-price__value">{children}</span>
    </p>
  );
}
