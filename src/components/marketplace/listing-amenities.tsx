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

function AmenityGlyph({ amenityKey }: { amenityKey: string }) {
  return (
    <span className="inline-flex size-3.5 shrink-0 items-center justify-center text-[10px] font-semibold" aria-hidden>
      {AMENITY_ICONS[amenityKey] ?? "•"}
    </span>
  );
}

export function ListingAmenityTags({
  amenities,
  labels,
}: {
  amenities: string[];
  labels: Record<string, string>;
}) {
  if (amenities.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {amenities.map((key) => (
        <li key={key}>
          <span className="listing-spec-badge listing-spec-badge--amenity">
            <AmenityGlyph amenityKey={key} />
            {labels[key] ?? key}
          </span>
        </li>
      ))}
    </ul>
  );
}
