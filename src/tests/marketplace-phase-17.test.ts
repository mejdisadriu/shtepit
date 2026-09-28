import { describe, expect, it } from "vitest";

import {
  buildListRowPrimarySpecs,
  buildListRowSecondarySpecs,
} from "@/lib/marketplace/list-row-specs";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

function minimalListing(overrides: Partial<PublicListingSummary>): PublicListingSummary {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Test",
    transactionType: "rent",
    price: "100",
    currency: "EUR",
    city: "Pristina",
    neighborhood: null,
    propertyType: "apartment",
    bedrooms: 2,
    bathrooms: "1",
    sizeSqm: "80",
    publishedAt: new Date(),
    createdAt: new Date(),
    description: null,
    floor: 3,
    furnished: false,
    parking: null,
    amenities: [],
    agency: { name: "Agency", logo: null, showName: true, showLogo: false },
    coverImageUrl: null,
    peekImageUrl: null,
    thumbUrls: [],
    imageCount: 0,
    contactPhone: null,
    whatsappPhone: null,
    ...overrides,
  };
}

describe("list row specs (Phase 17)", () => {
  it("builds primary specs only for populated fields", () => {
    const rows = buildListRowPrimarySpecs(minimalListing({ floor: null }));
    expect(rows.map((r) => r.key)).toEqual(["bedrooms", "size", "bathrooms"]);
    expect(rows[0]?.label).toBe("2 rooms");
  });

  it("builds secondary specs from parking, furnished, and amenities", () => {
    const rows = buildListRowSecondarySpecs(
      minimalListing({
        parking: "Garage",
        furnished: true,
        amenities: ["elevator", "balcony", "unknown_key"],
      }),
    );
    expect(rows.map((r) => r.label)).toEqual(["Garage", "Furnished", "Elevator", "Balcony"]);
  });
});
