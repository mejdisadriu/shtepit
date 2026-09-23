import { describe, expect, it } from "vitest";

import {
  computeMatch,
  type ClientMatchProfile,
  type PropertyMatchProfile,
} from "@/lib/matching/engine";

const baseClient = (): ClientMatchProfile => ({
  id: "client-1",
  stage: "active",
  desiredTransactionType: "sale",
  budgetMin: 200_000,
  budgetMax: 350_000,
  budgetCurrency: "EUR",
  propertyTypes: ["apartment"],
  bedroomsMin: 2,
  bedroomsMax: 3,
  preferredLocations: ["center"],
  requirements: "Furnished with parking, 90 m2",
});

const baseProperty = (): PropertyMatchProfile => ({
  id: "prop-1",
  title: "Bright apartment in the center",
  status: "active",
  transactionType: "sale",
  price: 280_000,
  currency: "EUR",
  propertyType: "apartment",
  bedrooms: 2,
  city: "Pristina",
  neighborhood: "City Center",
  addressLine1: "123 Main St",
  parking: "Garage spot",
  furnished: true,
  amenities: ["elevator", "balcony"],
  sizeSqm: 85,
  description: "Bright furnished apartment in the center with parking",
});

describe("computeMatch", () => {
  it("is deterministic for the same inputs", () => {
    const client = baseClient();
    const property = baseProperty();
    const a = computeMatch(client, property);
    const b = computeMatch(client, property);
    expect(a).toEqual(b);
  });

  it("returns score 0 when a hard constraint fails", () => {
    const client = baseClient();
    const property = { ...baseProperty(), transactionType: "rent" as const };
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(false);
    expect(result.score).toBe(0);
    expect(result.mismatches.some((m) => m.includes("Transaction"))).toBe(true);
  });

  it("marks missing client transaction as unknown, not fail", () => {
    const client = { ...baseClient(), desiredTransactionType: null };
    const property = baseProperty();
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(true);
    expect(result.unknowns.some((u) => u.startsWith("Transaction type"))).toBe(true);
  });

  it("fails location when preferred areas are set and do not match", () => {
    const client = { ...baseClient(), preferredLocations: ["peja"] };
    const property = baseProperty();
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(false);
    expect(result.score).toBe(0);
  });

  it("reports partial size when slightly below preference", () => {
    const client = baseClient();
    const property = { ...baseProperty(), sizeSqm: 75 };
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(true);
    expect(result.mismatches.some((m) => m.includes("slightly below"))).toBe(true);
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThan(100);
  });

  it("lists strengths with checkmarks for passing criteria", () => {
    const result = computeMatch(baseClient(), baseProperty());
    expect(result.strengths).toContain("Price ✓");
    expect(result.strengths).toContain("Bedrooms ✓");
    expect(result.strengths.some((s) => s.includes("Parking"))).toBe(true);
  });

  it("never invents data — unknown budget stays unknown", () => {
    const client = { ...baseClient(), budgetMin: null, budgetMax: null };
    const property = { ...baseProperty(), price: null };
    const result = computeMatch(client, property);
    expect(result.strengths).not.toContain("Price ✓");
    expect(result.unknowns.some((u) => u.startsWith("Price"))).toBe(true);
  });

  it("excludes unknown criteria from the percentage denominator", () => {
    const client = {
      ...baseClient(),
      desiredTransactionType: null,
      propertyTypes: [],
      preferredLocations: [],
      requirements: null,
    };
    const property = {
      ...baseProperty(),
      parking: null,
      furnished: false,
      sizeSqm: null,
      description: null,
    };
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(true);
    expect(result.score).toBeGreaterThan(0);
  });

  it("passes location when the area appears in the listing title", () => {
    const client = { ...baseClient(), preferredLocations: ["ulpian"] };
    const property = {
      ...baseProperty(),
      title: "banes me qera ulpian",
      city: null,
      neighborhood: null,
      addressLine1: null,
    };
    const result = computeMatch(client, property);
    expect(result.hardPass).toBe(true);
    expect(result.criteria.find((c) => c.key === "location")?.status).toBe("pass");
  });
});
