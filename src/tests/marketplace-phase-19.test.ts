import { describe, expect, it } from "vitest";

import { specKeyToBadgeVariant } from "@/lib/marketplace/spec-badge-variant";

describe("spec badge variants (Phase 19)", () => {
  it("maps spec keys to badge color families", () => {
    expect(specKeyToBadgeVariant("size")).toBe("size");
    expect(specKeyToBadgeVariant("bedrooms")).toBe("rooms");
    expect(specKeyToBadgeVariant("amenity-elevator")).toBe("amenity");
    expect(specKeyToBadgeVariant("transaction")).toBe("meta");
  });
});
