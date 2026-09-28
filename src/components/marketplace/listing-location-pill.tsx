import { MapPin } from "lucide-react";

import { cn } from "@/lib/utils";

export function ListingLocationPill({
  location,
  className,
  textClassName,
  compact,
}: {
  location: string;
  className?: string;
  textClassName?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "listing-detail-location",
        compact && "listing-detail-location--compact",
        className,
      )}
    >
      <span className="listing-feature-ring listing-feature-ring--location" aria-hidden>
        <MapPin className={cn(compact ? "size-4 stroke-[2.5]" : "size-5 stroke-[2.5]")} />
      </span>
      <span className={cn("listing-detail-location__text truncate", textClassName)}>{location}</span>
    </div>
  );
}
