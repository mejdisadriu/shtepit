import { describe, expect, it } from "vitest";

import { getMarketplaceMessages } from "@/lib/i18n/marketplace-messages";
import { normalizeMarketplaceLocale } from "@/lib/i18n/marketplace-locale";

describe("marketplace i18n", () => {
  it("defaults to Albanian locale", () => {
    expect(normalizeMarketplaceLocale(null)).toBe("sq");
  });

  it("includes the premium brand statement in Albanian", () => {
    const sq = getMarketplaceMessages("sq");
    expect(sq.hero.brandStatement).toBe("Faqja numër 1 më moderne në Kosovë për shtëpi.");
  });

  it("maps primary CTA labels", () => {
    const en = getMarketplaceMessages("en");
    expect(en.addProperty.label).toBe("Add Property");
    expect(en.askAi.label).toBe("Ask AI");
    expect(en.guestListing.submit).toBe("Submit for confirmation");
  });

  it("exposes Albanian guest listing copy", () => {
    const sq = getMarketplaceMessages("sq");
    expect(sq.guestListing.submit).toBe("Dërgo për konfirmim");
  });
});
