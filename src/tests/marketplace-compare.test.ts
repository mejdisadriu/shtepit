import { describe, expect, it, beforeEach, vi } from "vitest";

import {
  MARKETPLACE_COMPARE_MAX_ITEMS,
  readCompareListingIds,
  writeCompareListingIds,
} from "@/lib/marketplace/compare";

function mockBrowserStorage() {
  const map = new Map<string, string>();
  const storage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => map.clear(),
  };
  vi.stubGlobal("window", {
    localStorage: storage,
    dispatchEvent: vi.fn(),
  });
  return map;
}

describe("marketplace compare listings", () => {
  beforeEach(() => {
    mockBrowserStorage().clear();
  });

  it("reads and writes compare ids with max cap", () => {
    expect(readCompareListingIds()).toEqual([]);

    const ids = ["a", "b", "c", "d", "e"];
    writeCompareListingIds(ids);
    expect(readCompareListingIds()).toEqual(ids.slice(-MARKETPLACE_COMPARE_MAX_ITEMS));
  });

  it("deduplicates ids on write", () => {
    writeCompareListingIds(["x", "y", "x"]);
    expect(readCompareListingIds()).toEqual(["x", "y"]);
  });
});