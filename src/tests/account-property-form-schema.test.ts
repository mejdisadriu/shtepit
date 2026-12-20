import { describe, expect, it } from "vitest";

import { accountPropertyFormSchema } from "@/lib/validation/account-property";

describe("accountPropertyFormSchema", () => {
  it("accepts only core fields", () => {
    const parsed = accountPropertyFormSchema.safeParse({
      title: "Banesë në qendër",
      transactionType: "sale",
      propertyType: "apartment",
      city: "Prishtinë",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects missing property type", () => {
    const parsed = accountPropertyFormSchema.safeParse({
      title: "Test",
      transactionType: "sale",
      city: "Prishtinë",
      propertyType: "",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows optional contact empty", () => {
    const parsed = accountPropertyFormSchema.safeParse({
      title: "Test",
      transactionType: "rent",
      propertyType: "house",
      city: "Prizren",
      contactEmail: "",
      contactPhone: "",
    });
    expect(parsed.success).toBe(true);
  });

  it("feeds propertyFormSchema when optionals are empty", async () => {
    const { propertyFormSchema } = await import("@/lib/validation/properties");
    const raw = {
      title: "Test",
      transactionType: "sale",
      propertyType: "apartment",
      city: "Prishtinë",
      price: "",
      currency: "EUR",
      neighborhood: "",
      bedrooms: "",
      bathrooms: "",
      sizeSqm: "",
      description: "",
      contactEmail: "",
      contactPhone: "",
      website: "",
    };
    const account = accountPropertyFormSchema.safeParse(raw);
    expect(account.success).toBe(true);
    if (!account.success) return;
    const property = propertyFormSchema.safeParse({
      ...account.data,
      status: "active",
      marketplaceVisible: true,
      listingAgentId: null,
      marketplaceWhatsappPhone: null,
    });
    expect(property.success).toBe(true);
  });

  it("ignores invalid optional email", () => {
    const parsed = accountPropertyFormSchema.safeParse({
      title: "Test",
      transactionType: "sale",
      propertyType: "apartment",
      city: "Prishtinë",
      contactEmail: "not-an-email",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.contactEmail).toBeNull();
  });
});
