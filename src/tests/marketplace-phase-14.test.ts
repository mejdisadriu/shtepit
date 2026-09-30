import { describe, expect, it } from "vitest";

import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

describe("marketplace results view (Phase 14)", () => {
  it("defaults view to grid", () => {
    const q = marketplaceListQuerySchema.parse({});
    expect(q.view).toBe("grid");
  });

  it("preserves list view in query string", () => {
    const q = marketplaceListQuerySchema.parse({ view: "list", city: "Pristina" });
    expect(marketplaceQueryString(q)).toContain("view=list");
    expect(marketplaceQueryString(q)).toContain("city=Prishtin%C3%AB");
  });

  it("omits grid view from query string", () => {
    const q = marketplaceListQuerySchema.parse({ view: "grid" });
    expect(marketplaceQueryString(q)).not.toContain("view=");
  });

  it("preserves map view in query string", () => {
    const q = marketplaceListQuerySchema.parse({ view: "map" });
    expect(marketplaceQueryString(q)).toContain("view=map");
  });
});
