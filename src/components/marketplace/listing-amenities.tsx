const AMENITY_ICONS: Record<string, string> = {
  elevator: "↕",
  balcony: "☀",
  terrace: "▭",
  garden: "G",
  pool: "O",
  garage: "P",
  air_conditioning: "AC",
  heating: "H",
  fireplace: "F",
  storage: "S",
  security: "Sec",
  concierge: "C",
  pet_friendly: "Pet",
  wheelchair_access: "A11y",
};

export function ListingAmenityTags({
  amenities,
  labels,
}: {
  amenities: string[];
  labels: Record<string, string>;
}) {
  if (amenities.length === 0) return null;

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {amenities.map((key) => (
        <li
          key={key}
          className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 text-[13px] text-foreground"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm" aria-hidden>
            {AMENITY_ICONS[key] ?? "•"}
          </span>
          <span>{labels[key] ?? key}</span>
        </li>
      ))}
    </ul>
  );
}
