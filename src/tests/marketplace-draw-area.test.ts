import { describe, expect, it } from "vitest";

import {
  encodeDrawAreaParam,
  parseDrawAreaParam,
  pointInPolygon,
  simplifyDrawAreaPoints,
} from "@/lib/marketplace/draw-area-polygon";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

describe("draw area polygon", () => {
  const square: { lat: number; lng: number }[] = [
    { lat: 42.66, lng: 21.1 },
    { lat: 42.66, lng: 21.2 },
    { lat: 42.7, lng: 21.2 },
    { lat: 42.7, lng: 21.1 },
  ];

  it("pointInPolygon detects inside vs outside", () => {
    expect(pointInPolygon(42.68, 21.15, square)).toBe(true);
    expect(pointInPolygon(42.5, 21.15, square)).toBe(false);
  });

  it("encodes and parses round-trip", () => {
    const encoded = encodeDrawAreaParam(square);
    const parsed = parseDrawAreaParam(encoded);
    expect(parsed?.length).toBeGreaterThanOrEqual(3);
    expect(parsed?.[0]?.lat).toBeCloseTo(42.66, 2);
  });

  it("rejects drawArea combined with radius in schema", () => {
    const bad = marketplaceListQuerySchema.safeParse({
      centerLat: 42.6,
      centerLng: 21.1,
      radiusKm: 2,
      drawArea: encodeDrawAreaParam(square),
    });
    expect(bad.success).toBe(false);
  });

  it("serializes drawArea in query string", () => {
    const q = marketplaceListQuerySchema.parse({
      drawArea: encodeDrawAreaParam(square),
    });
    expect(marketplaceQueryString(q)).toContain("drawArea=");
  });

  it("simplify reduces dense strokes", () => {
    const dense = Array.from({ length: 200 }, (_, i) => ({
      lat: 42.66 + i * 0.0001,
      lng: 21.1 + i * 0.0001,
    }));
    expect(simplifyDrawAreaPoints(dense).length).toBeLessThanOrEqual(80);
  });
});
