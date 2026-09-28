import { describe, expect, it } from "vitest";

import {
  ORGANIZATION_NAME_COOLDOWN_MS,
  organizationNameRenameEligibility,
} from "@/lib/organizations/rename-policy";

describe("organizationNameRenameEligibility", () => {
  it("allows rename when never changed before", () => {
    expect(organizationNameRenameEligibility(null)).toEqual({
      allowed: true,
      nextEligibleAt: null,
    });
  });

  it("blocks rename within 30 days", () => {
    const changed = new Date("2026-01-01T12:00:00Z");
    const now = new Date(changed.getTime() + ORGANIZATION_NAME_COOLDOWN_MS - 1000);
    const result = organizationNameRenameEligibility(changed, now);
    expect(result.allowed).toBe(false);
    expect(result.nextEligibleAt?.getTime()).toBe(
      changed.getTime() + ORGANIZATION_NAME_COOLDOWN_MS,
    );
  });

  it("allows rename after cooldown", () => {
    const changed = new Date("2026-01-01T12:00:00Z");
    const now = new Date(changed.getTime() + ORGANIZATION_NAME_COOLDOWN_MS);
    expect(organizationNameRenameEligibility(changed, now)).toEqual({
      allowed: true,
      nextEligibleAt: null,
    });
  });
});
