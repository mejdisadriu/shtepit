import { describe, expect, it } from "vitest";

import {
  filterPresentableLocations,
  formatListingDisplayTitle,
  isPresentableLocationName,
} from "@/lib/marketplace/listing-presentation";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

function summary(partial: Partial<PublicListingSummary>): PublicListingSummary {
  return {
    id: "1",
    title: "CRM WA Listing 1790366946084",
    transactionType: "rent",
    price: "450",
    currency: "EUR",
    city: "Pristina",
    neighborhood: null,
    propertyType: "apartment",
    bedrooms: 2,
    bathrooms: "1",
    sizeSqm: "86",
    publishedAt: null,
    createdAt: new Date(),
    agency: { name: "Agency", logo: null, showName: true, showLogo: false },
    coverImageUrl: null,
    peekImageUrl: null,
    description: null,
    floor: null,
    furnished: false,
    parking: null,
    amenities: [],
    thumbUrls: [],
    imageCount: 0,
    contactPhone: null,
    whatsappPhone: null,
    ...partial,
  };
}

describe("listing-presentation", () => {
  it("replaces CRM-generated titles with readable fallbacks", () => {
    expect(formatListingDisplayTitle(summary({}))).toBe("Apartment in Pristina");
  });

  it("keeps human titles", () => {
    expect(formatListingDisplayTitle(summary({ title: "Modern home" }))).toBe("Modern home");
  });

  it("filters junk location names", () => {
    expect(isPresentableLocationName("dfgdfg")).toBe(false);
    expect(isPresentableLocationName("Pristina")).toBe(true);
    expect(
      filterPresentableLocations([
        { city: "Pristina", listingCount: 3 },
        { city: "dfgdfg", listingCount: 1 },
      ]),
    ).toEqual([{ city: "Pristina", listingCount: 3 }]);
  });

  it("avoids junk cities in generated titles", () => {
    expect(
      formatListingDisplayTitle(summary({ city: "dfgdfg", propertyType: "villa", title: "cbncv" })),
    ).toBe("Villa");
  });
});
