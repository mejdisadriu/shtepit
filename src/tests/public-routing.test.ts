import { describe, expect, it } from "vitest";

import {
  isProtectedAgencyPath,
  isPublicPath,
} from "@/lib/routing/public-paths";

describe("public routing", () => {
  it("treats marketplace and home as public", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/marketplace")).toBe(true);
    expect(isPublicPath("/marketplace/abc-123")).toBe(true);
    expect(isPublicPath("/share/token")).toBe(true);
  });

  it("treats org workspace paths as protected", () => {
    expect(isProtectedAgencyPath("/kosova-real-estate")).toBe(true);
    expect(isProtectedAgencyPath("/kosova-real-estate/settings")).toBe(true);
    expect(isProtectedAgencyPath("/organizations/new")).toBe(true);
  });

  it("does not protect marketplace paths as agency", () => {
    expect(isProtectedAgencyPath("/marketplace")).toBe(false);
    expect(isPublicPath("/marketplace")).toBe(true);
  });

  it("allows email verification without a session", () => {
    expect(isPublicPath("/verify-email")).toBe(true);
    expect(isProtectedAgencyPath("/verify-email")).toBe(false);
    expect(isPublicPath("/forgot-password")).toBe(true);
    expect(isPublicPath("/reset-password")).toBe(true);
  });
});
