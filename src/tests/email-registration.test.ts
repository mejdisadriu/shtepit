import { describe, expect, it } from "vitest";

import { normalizeAuthEmail } from "@/lib/auth/email-registration";

describe("normalizeAuthEmail", () => {
  it("lowercases and trims", () => {
    expect(normalizeAuthEmail("  User@Example.COM  ")).toBe("user@example.com");
  });
});
