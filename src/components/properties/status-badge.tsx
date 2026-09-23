import {
  PROPERTY_STATUS_LABELS,
  type PropertyStatus,
} from "@/lib/properties/domain";
import { cn } from "@/lib/utils";

const tones: Record<PropertyStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  active: "bg-brand-subtle text-brand",
  reserved: "bg-amber-500/10 text-amber-900 dark:text-amber-100",
  sold: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  rented: "bg-sky-500/10 text-sky-900 dark:text-sky-100",
  archived: "bg-muted/80 text-muted-foreground",
};

export function PropertyStatusBadge({
  status,
  className,
}: {
  status: PropertyStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
        tones[status],
        className,
      )}
    >
      {PROPERTY_STATUS_LABELS[status]}
    </span>
  );
}
