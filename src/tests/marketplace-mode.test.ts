import { describe, expect, it } from "vitest";

import {
  accentModeToSurfaceMode,
  transactionTypeToAccentMode,
} from "@/lib/marketplace/marketplace-mode";

describe("transactionTypeToAccentMode", () => {
  it("maps rent and sale", () => {
    expect(transactionTypeToAccentMode("rent")).toBe("rent");
    expect(transactionTypeToAccentMode("sale")).toBe("sale");
  });

  it("defaults to orange palette mode when unset", () => {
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
