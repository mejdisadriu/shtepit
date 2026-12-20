import { describe, expect, it } from "vitest";

import {
  MARKETPLACE_MAP_DRAW_PARAM,
  marketplaceMapDrawBrowseHref,
  mergeHeroFormIntoListQuery,
} from "@/lib/marketplace/map-browse-nav";
import { marketplaceListQuerySchema } from "@/lib/validation/marketplace";

describe("hero draw on map (Phase 35)", () => {
  it("builds map draw href with view=map and mapDraw flag", () => {
    const q = marketplaceListQuerySchema.parse({
      transactionType: "rent",
      city: "Prishtinë",
    });
    const href = marketplaceMapDrawBrowseHref(q);
    expect(href).toContain("view=map");
    expect(href).toContain(`${MARKETPLACE_MAP_DRAW_PARAM}=1`);
    expect(href).toMatch(/#listings$/);
  });

  it("merges hero form fields and clears geo params", () => {
    const base = marketplaceListQuerySchema.parse({
      transactionType: "sale",
      centerLat: 42.66,
      centerLng: 21.16,
      radiusKm: 2,
    });
    const fd = new FormData();
    fd.set("q", "Ulpiana");
    fd.set("minPrice", "200");
    fd.set("propertyType", "apartment");
    const merged = mergeHeroFormIntoListQuery(base, fd);
    expect(merged.q).toBe("Ulpiana");
    expect(merged.minPrice).toBe(200);
    expect(merged.propertyType).toBe("apartment");
    expect(merged.transactionType).toBe("sale");
    expect(merged.page).toBe(1);
    expect(merged.centerLat).toBeUndefined();
    expect(merged.radiusKm).toBeUndefined();
    expect(merged.drawArea).toBeUndefined();
  });
});
