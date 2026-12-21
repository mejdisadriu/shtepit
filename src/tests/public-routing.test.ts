import { describe, expect, it } from "vitest";

import {
  isProtectedAgencyPath,
  isPublicPath,
} from "@/lib/routing/public-paths";

describe("public routing", () => {
  it("treats consumer site paths as public", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/listing/abc-123")).toBe(true);
    expect(isPublicPath("/favorites")).toBe(true);
    expect(isPublicPath("/list-property")).toBe(true);
    expect(isPublicPath("/share/token")).toBe(true);
    expect(isPublicPath("/agencies")).toBe(true);
    expect(isPublicPath("/agencies/kosova-real-estate")).toBe(true);
    expect(isPublicPath("/exclusive")).toBe(true);
    expect(isPublicPath("/guides/first-time-buyer")).toBe(true);
    expect(isPublicPath("/locations/prishtina")).toBe(true);
  });

  it("treats org workspace paths as protected", () => {
    expect(isProtectedAgencyPath("/kosova-real-estate")).toBe(true);
    expect(isProtectedAgencyPath("/kosova-real-estate/settings")).toBe(true);
    expect(isProtectedAgencyPath("/organizations/new")).toBe(true);
  });

  it("does not protect marketplace paths as agency", () => {
    expect(isProtectedAgencyPath("/")).toBe(false);
    expect(isPublicPath("/")).toBe(true);
    expect(isProtectedAgencyPath("/exclusive")).toBe(false);
    expect(isProtectedAgencyPath("/agencies")).toBe(false);
    expect(isProtectedAgencyPath("/market")).toBe(false);
  });

  it("allows email verification without a session", () => {
    expect(isPublicPath("/verify-email")).toBe(true);
    expect(isProtectedAgencyPath("/verify-email")).toBe(false);
    expect(isPublicPath("/forgot-password")).toBe(true);
    expect(isPublicPath("/reset-password")).toBe(true);
  });
});
