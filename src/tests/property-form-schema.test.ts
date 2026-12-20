import { describe, expect, it } from "vitest";

import { propertyFormSchema } from "@/lib/validation/properties";

describe("propertyFormSchema", () => {
  it("defaults marketplaceVisible to true when the create form omits the field", () => {
    const parsed = propertyFormSchema.safeParse({
      title: "banes me qera ulpian",
      status: "active",
      transactionType: "rent",
      city: "Prishtinë",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.marketplaceVisible).toBe(true);
  });

  it("accepts null listing agent and whatsapp for private seller create", () => {
    const parsed = propertyFormSchema.safeParse({
      title: "Banesë",
      city: "Prishtinë",
      status: "active",
      transactionType: "sale",
      propertyType: "apartment",
      listingAgentId: null,
      marketplaceWhatsappPhone: null,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.listingAgentId).toBeNull();
    expect(parsed.data.marketplaceWhatsappPhone).toBeNull();
  });

  it("honours explicit marketplaceVisible=false", () => {
    const parsed = propertyFormSchema.safeParse({
      title: "Hidden",
      city: "Prishtinë",
      marketplaceVisible: "false",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.marketplaceVisible).toBe(false);
  });
});
