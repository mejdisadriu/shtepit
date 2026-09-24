import type { LucideIcon } from "lucide-react";

import { specKeyToBadgeVariant, type SpecBadgeVariant } from "@/lib/marketplace/spec-badge-variant";

export function ListingSpecBadge({
  specKey,
  label,
  icon: Icon,
  variant,
}: {
  specKey?: string;
  label: string;
  icon: LucideIcon;
  variant?: SpecBadgeVariant;
}) {
  const v = variant ?? (specKey ? specKeyToBadgeVariant(specKey) : "meta");
  return (
    <span className={`listing-spec-badge listing-spec-badge--${v}`}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {label}
    </span>
  );
}

export function ListingSpecBadgeList({
  items,
  iconForKey,
}: {
  items: { key: string; label: string }[];
  iconForKey: (key: string) => LucideIcon;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map(({ key, label }) => (
        <li key={key}>
          <ListingSpecBadge specKey={key} label={label} icon={iconForKey(key)} />
        </li>
      ))}
    </ul>
  );
}
