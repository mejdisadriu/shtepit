import { describe, expect, it } from "vitest";

import { buildListingFeatureRows } from "@/lib/marketplace/listing-detail";
import type { PublicListingDetail } from "@/lib/marketplace/queries";

function minimalListing(overrides: Partial<PublicListingDetail>): PublicListingDetail {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Test",
    transactionType: "rent",
    price: "100",
    currency: "EUR",
    city: "Pristina",
    neighborhood: null,
    addressLine1: null,
    addressLine2: null,
    updatedAt: new Date(),
    propertyType: "apartment",
    bedrooms: 2,
    bathrooms: "1",
    sizeSqm: "80",
    floor: 3,
    publishedAt: new Date(),
    createdAt: new Date(),
    description: null,
    agency: { name: "Agency", logo: null, showName: true, showLogo: false },
    coverImageUrl: null,
    peekImageUrl: null,
    thumbUrls: [],
    imageCount: 0,
    amenities: [],
    furnished: false,
    parking: null,
    yearBuilt: null,
    country: "Kosovo",
    latitude: null,
    longitude: null,
    contactEmail: null,
    contactPhone: null,
    whatsappPhone: null,
    images: [],
    ...overrides,
  };
}

describe("buildListingFeatureRows", () => {
  it("includes only populated fields", () => {
    const rows = buildListingFeatureRows(minimalListing({ furnished: false, parking: null, floor: null }));
    const keys = rows.map((r) => r.key);
    expect(keys).toContain("transaction");
    expect(keys).toContain("bedrooms");
    expect(keys).not.toContain("furnished");
    expect(keys).not.toContain("floor");
    expect(keys).not.toContain("parking");
  });

  it("adds furnished and parking when set", () => {
    const rows = buildListingFeatureRows(
      minimalListing({ furnished: true, parking: "Garage", yearBuilt: 2010 }),
    );
    expect(rows.some((r) => r.key === "furnished")).toBe(true);
    expect(rows.some((r) => r.key === "parking" && r.value === "Garage")).toBe(true);
    expect(rows.some((r) => r.key === "yearBuilt")).toBe(true);
  });
});
