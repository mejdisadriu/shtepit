import { describe, expect, it } from "vitest";

import { transactionTypeToAccentMode } from "@/lib/marketplace/marketplace-mode";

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
