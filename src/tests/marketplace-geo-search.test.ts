import { describe, expect, it } from "vitest";

import { formatRadiusLabel, haversineKm } from "@/lib/marketplace/geo-search";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

describe("marketplace geo search", () => {
  it("haversineKm returns ~0 for same point", () => {
    expect(haversineKm(42.6629, 21.1655, 42.6629, 21.1655)).toBeCloseTo(0, 5);
  });

  it("haversineKm Pristina to Prizren is roughly 55–75 km", () => {
    const km = haversineKm(42.6629, 21.1655, 42.2139, 20.7397);
    expect(km).toBeGreaterThan(55);
    expect(km).toBeLessThan(75);
  });

  it("formatRadiusLabel uses meters under 1 km", () => {
    expect(formatRadiusLabel(0.5)).toBe("500 m");
  });

  it("requires full geo triple in schema", () => {
    const bad = marketplaceListQuerySchema.safeParse({
      centerLat: 42.6,
      centerLng: 21.1,
    });
    expect(bad.success).toBe(false);

    const good = marketplaceListQuerySchema.parse({
      centerLat: 42.6,
      centerLng: 21.1,
      radiusKm: 2,
      view: "map",
    });
    expect(good.radiusKm).toBe(2);
  });

  it("serializes geo params in query string", () => {
    const q = marketplaceListQuerySchema.parse({
      view: "map",
      centerLat: 42.6629,
      centerLng: 21.1655,
      radiusKm: 2,
    });
    const qs = marketplaceQueryString(q);
    expect(qs).toContain("view=map");
    expect(qs).toContain("centerLat=");
    expect(qs).toContain("radiusKm=2");
  });
});
