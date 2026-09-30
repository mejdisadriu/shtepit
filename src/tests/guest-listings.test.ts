import { describe, expect, it } from "vitest";

import { normalizeAuthEmail } from "@/lib/auth/email-registration";
import { guestPropertyFormSchema } from "@/lib/validation/guest-property";

describe("guestPropertyFormSchema", () => {
  it("accepts listing without contact", () => {
    const parsed = guestPropertyFormSchema.safeParse({
      title: "Apartament në Prishtinë",
      city: "Prishtinë",
      transactionType: "sale",
    });
    expect(parsed.success).toBe(true);
  });

  it("normalizes optional contact email", () => {
    const parsed = guestPropertyFormSchema.safeParse({
      title: "Shtëpi",
      city: "Prizren",
      contactEmail: "  Seller@Example.COM ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.contactEmail).toBe("seller@example.com");
    }
  });
});

describe("guest listing claim email match", () => {
  it("matches sign-up email to stored guest contact", () => {
    const stored = normalizeAuthEmail("  Seller@Example.COM ");
    const signUp = normalizeAuthEmail("seller@example.com");
    expect(stored).toBe(signUp);
  });
});
