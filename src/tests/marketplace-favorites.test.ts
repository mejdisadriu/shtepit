import { describe, expect, it, beforeEach, vi } from "vitest";

import {
  MARKETPLACE_FAVORITES_STORAGE_KEY,
  readFavoriteListingIds,
  toggleFavoriteListingId,
  writeFavoriteListingIds,
} from "@/lib/marketplace/favorites";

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

describe("marketplace favorites storage", () => {
  beforeEach(() => {
    mockBrowserStorage().clear();
  });

  it("toggles listing ids", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(toggleFavoriteListingId(id)).toBe(true);
    expect(readFavoriteListingIds()).toEqual([id]);
    expect(toggleFavoriteListingId(id)).toBe(false);
    expect(readFavoriteListingIds()).toEqual([]);
  });

  it("dedupes on write", () => {
    const a = "11111111-1111-4111-8111-111111111111";
    const b = "22222222-2222-4222-8222-222222222222";
    writeFavoriteListingIds([a, a, b]);
    expect(readFavoriteListingIds()).toEqual([a, b]);
  });
});
