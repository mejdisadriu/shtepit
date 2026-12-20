import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

/** Preserves active list-query params across partial filter forms. */
export function MarketplaceSearchHiddenFields({
  query,
  omit = [],
}: {
  query: MarketplaceListQuery;
  omit?: (keyof MarketplaceListQuery)[];
}) {
  const skip = new Set(omit);
  const hidden = (name: string, value: string | number | undefined) => {
    if (value === undefined || value === "") return null;
    return <input key={name} type="hidden" name={name} value={String(value)} />;
  };

  return (
    <>
      {!skip.has("q") && query.q ? hidden("q", query.q) : null}
      {!skip.has("neighborhood") && query.neighborhood
        ? hidden("neighborhood", query.neighborhood)
        : null}
      {!skip.has("minPrice") && query.minPrice !== undefined
        ? hidden("minPrice", query.minPrice)
        : null}
      {!skip.has("maxPrice") && query.maxPrice !== undefined
        ? hidden("maxPrice", query.maxPrice)
        : null}
      {!skip.has("bedroomsMin") && query.bedroomsMin !== undefined
        ? hidden("bedroomsMin", query.bedroomsMin)
        : null}
      {!skip.has("bathroomsMin") && query.bathroomsMin !== undefined
        ? hidden("bathroomsMin", query.bathroomsMin)
        : null}
      {!skip.has("minSizeSqm") && query.minSizeSqm !== undefined
        ? hidden("minSizeSqm", query.minSizeSqm)
        : null}
      {!skip.has("maxSizeSqm") && query.maxSizeSqm !== undefined
        ? hidden("maxSizeSqm", query.maxSizeSqm)
        : null}
      {!skip.has("furnished") && query.furnished === true ? (
        <input type="hidden" name="furnished" value="true" />
      ) : null}
      {!skip.has("furnished") && query.furnished === false ? (
        <input type="hidden" name="furnished" value="false" />
      ) : null}
      {!skip.has("amenities") && query.amenities?.length ? (
        <input type="hidden" name="amenities" value={query.amenities.join(",")} />
      ) : null}
      {!skip.has("agencySlug") && query.agencySlug ? hidden("agencySlug", query.agencySlug) : null}
      {!skip.has("centerLat") && query.centerLat !== undefined
        ? hidden("centerLat", query.centerLat)
        : null}
      {!skip.has("centerLng") && query.centerLng !== undefined
        ? hidden("centerLng", query.centerLng)
        : null}
      {!skip.has("radiusKm") && query.radiusKm !== undefined
        ? hidden("radiusKm", query.radiusKm)
        : null}
      {!skip.has("drawArea") && query.drawArea?.trim()
        ? hidden("drawArea", query.drawArea.trim())
        : null}
      {!skip.has("view") && query.view !== "grid" ? hidden("view", query.view) : null}
    </>
  );
}