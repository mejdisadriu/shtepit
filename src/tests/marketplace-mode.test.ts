import { describe, expect, it } from "vitest";

import {
  accentModeToSurfaceMode,
  browseModeToAccentMode,
  marketplaceHrefForBrowseMode,
  resolveMarketplaceBrowseMode,
  transactionTypeToAccentMode,
} from "@/lib/marketplace/marketplace-mode";

describe("transactionTypeToAccentMode", () => {
  it("maps rent and sale", () => {
    expect(transactionTypeToAccentMode("rent")).toBe("rent");
    expect(transactionTypeToAccentMode("sale")).toBe("sale");
  });

  it("defaults to rent palette when unset", () => {
    expect(transactionTypeToAccentMode(null)).toBe("default");
    expect(transactionTypeToAccentMode(undefined)).toBe("default");
    expect(transactionTypeToAccentMode("")).toBe("default");
  });
});

describe("accentModeToSurfaceMode", () => {
  it("maps accent modes to DOM surface modes", () => {
    expect(accentModeToSurfaceMode("default")).toBe("rent");
    expect(accentModeToSurfaceMode("rent")).toBe("rent");
    expect(accentModeToSurfaceMode("sale")).toBe("sale");
    expect(accentModeToSurfaceMode("auction")).toBe("auction");
    expect(accentModeToSurfaceMode("sell")).toBe("sell");
  });
});

describe("resolveMarketplaceBrowseMode", () => {
  it("prefers URL transaction type", () => {
    expect(
      resolveMarketplaceBrowseMode({
        urlTransactionType: "sale",
        listingTransactionType: "rent",
        pathname: "/marketplace",
      }),
    ).toBe("sale");
  });

  it("uses listing type on property detail when URL has no transaction", () => {
    expect(
      resolveMarketplaceBrowseMode({
        urlTransactionType: null,
        listingTransactionType: "rent",
        pathname: "/marketplace/abc-123",
      }),
    ).toBe("rent");
  });

  it("defaults to rent", () => {
    expect(
      resolveMarketplaceBrowseMode({
        urlTransactionType: null,
        listingTransactionType: null,
        pathname: "/marketplace",
      }),
    ).toBe("rent");
  });
});

describe("browseModeToAccentMode", () => {
  it("maps browse modes", () => {
    expect(browseModeToAccentMode("rent")).toBe("rent");
    expect(browseModeToAccentMode("sale")).toBe("sale");
    expect(browseModeToAccentMode("auction")).toBe("auction");
  });
});

describe("marketplaceHrefForBrowseMode", () => {
  it("does not filter listings by browse mode", () => {
    expect(marketplaceHrefForBrowseMode("rent")).toBe("/marketplace");
    expect(marketplaceHrefForBrowseMode("sale")).toBe("/marketplace");
    expect(marketplaceHrefForBrowseMode("auction")).toBe("/marketplace");
  });
});
