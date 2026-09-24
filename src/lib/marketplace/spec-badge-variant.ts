export type SpecBadgeVariant =
  | "size"
  | "rooms"
  | "bathrooms"
  | "floor"
  | "parking"
  | "furnished"
  | "amenity"
  | "meta";

export function specKeyToBadgeVariant(specKey: string): SpecBadgeVariant {
  if (specKey === "size") return "size";
  if (specKey === "bedrooms") return "rooms";
  if (specKey === "bathrooms") return "bathrooms";
  if (specKey === "floor") return "floor";
  if (specKey === "parking") return "parking";
  if (specKey === "furnished") return "furnished";
  if (specKey.startsWith("amenity-")) return "amenity";
  if (specKey === "transaction" || specKey === "propertyType") return "meta";
  return "meta";
}
