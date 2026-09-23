import { describe, expect, it } from "vitest";

import { marketplaceSettingsSchema } from "@/lib/validation/marketplace";

describe("marketplaceSettingsSchema", () => {
  it("treats absent enabled as false and explicit true as enabled", () => {
    expect(marketplaceSettingsSchema.parse({ enabled: false }).enabled).toBe(false);
    expect(marketplaceSettingsSchema.parse({ enabled: true }).enabled).toBe(true);
    expect(marketplaceSettingsSchema.parse({}).enabled).toBe(false);
  });
});
