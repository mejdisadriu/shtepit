import { describe, expect, it } from "vitest";

import { propertyFormSchema } from "@/lib/validation/properties";

describe("propertyFormSchema", () => {
  it("defaults marketplaceVisible to true when the create form omits the field", () => {
    const parsed = propertyFormSchema.safeParse({
      title: "banes me qera ulpian",
      status: "active",
      transactionType: "rent",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.marketplaceVisible).toBe(true);
  });

  it("honours explicit marketplaceVisible=false", () => {
    const parsed = propertyFormSchema.safeParse({
      title: "Hidden",
      marketplaceVisible: "false",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.marketplaceVisible).toBe(false);
  });
});
