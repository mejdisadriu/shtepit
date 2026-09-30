import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/config/env", () => ({
  resolvePublicAppUrl: () => "https://www.shtepit.com",
}));

describe("normalize auth links", () => {
  it("rewrites verification API links to the public route", async () => {
    const { normalizeVerificationLink } = await import("@/lib/auth/normalize-auth-links");
    const out = normalizeVerificationLink(
      "https://www.shtepit.com/api/auth/verify-email?token=abc&callbackURL=%2F",
    );
    expect(out).toBe(
      "https://www.shtepit.com/verify-email?token=abc&callbackURL=%2F",
    );
  });

  it("rewrites reset links to the reset password page", async () => {
    const { normalizeResetPasswordLink } = await import("@/lib/auth/normalize-auth-links");
    const out = normalizeResetPasswordLink(
      "https://www.shtepit.com/api/auth/reset-password?token=xyz",
    );
    expect(out).toBe("https://www.shtepit.com/reset-password?token=xyz");
  });
});
