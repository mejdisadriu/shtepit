import { describe, expect, it } from "vitest";

import { signUpSchema } from "@/lib/validation/auth";

describe("signUpSchema", () => {
  it("requires matching passwords", () => {
    const result = signUpSchema.safeParse({
      name: "Test",
      email: "test@example.com",
      password: "secret1",
      confirmPassword: "secret2",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes("confirmPassword"))).toBe(
        true,
      );
    }
  });

  it("accepts passwords with at least 6 characters", () => {
    const result = signUpSchema.safeParse({
      name: "Test",
      email: "test@example.com",
      password: "sixsix",
      confirmPassword: "sixsix",
    });
    expect(result.success).toBe(true);
  });
});
