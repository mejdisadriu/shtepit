/** Multi-accent field identities for cursor-reactive glass UI. */
export type SpatialFieldAccent =
  | "location"
  | "propertyType"
  | "price"
  | "surface"
  | "bedrooms"
  | "date"
  | "brand";

export const SPATIAL_ACCENT_VAR: Record<SpatialFieldAccent, string> = {
  location: "var(--accent-field-location)",
  propertyType: "var(--accent-field-type)",
  price: "var(--accent-field-price)",
  surface: "var(--accent-field-surface)",
  bedrooms: "var(--accent-field-bedrooms)",
  date: "var(--accent-field-date)",
  brand: "var(--brand)",
};
