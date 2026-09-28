import { describe, expect, it } from "vitest";

import {
  buildListingWhatsAppHref,
  buildListingWhatsAppHrefForListing,
  buildListingWhatsAppMessage,
  resolveMarketplaceWhatsAppPhone,
} from "@/lib/marketplace/whatsapp-inquiry";
import type { PublicListingDetail } from "@/lib/marketplace/queries";

const baseListing = {
  id: "7ebb3919-465b-4012-93fc-d3e310947bea",
  title: "Modern home",
  price: "250000",
  currency: "EUR",
  city: "Prishtina",
  neighborhood: "Ulpiana",
  country: "Kosovo",
  coverImageUrl: "/api/marketplace/media/7ebb3919-465b-4012-93fc-d3e310947bea/cover",
  agency: { name: "Demo Agency", logo: null, showName: true, showLogo: false },
} as unknown as PublicListingDetail;

describe("marketplace WhatsApp inquiry", () => {
  it("builds a message with listing id, link, and photo", () => {
    const message = buildListingWhatsAppMessage(baseListing, "https://shtepit.com");
    expect(message).toContain("Modern home");
    expect(message).toContain(baseListing.id);
    expect(message).toContain("https://shtepit.com/marketplace/");
    expect(message).toContain("https://shtepit.com/api/marketplace/media/");
    expect(message).toContain("Demo Agency");
  });

  it("builds wa.me href with normalized phone", () => {
    const href = buildListingWhatsAppHref(baseListing, "https://shtepit.com", "+383 44 123 456");
    expect(href).toMatch(/^https:\/\/wa\.me\/38344123456\?text=/);
  });

  it("prefers listing WhatsApp then agency public phone", () => {
    expect(
      resolveMarketplaceWhatsAppPhone({
        whatsappPhone: "+38344111222",
        contactPhone: "+38344333444",
      }),
    ).toBe("+38344111222");
    expect(
      resolveMarketplaceWhatsAppPhone({
        whatsappPhone: null,
        contactPhone: "+38344333444",
      }),
    ).toBe("+38344333444");
    const href = buildListingWhatsAppHrefForListing(
      { ...baseListing, whatsappPhone: null, contactPhone: "+38344333444" } as typeof baseListing,
      "https://shtepit.com",
    );
    expect(href).toMatch(/^https:\/\/wa\.me\/38344333444\?text=/);
  });

  it("normalizes Kosovo local numbers starting with 0", () => {
    const href = buildListingWhatsAppHref(baseListing, "https://shtepit.com", "044 123 456");
    expect(href).toMatch(/^https:\/\/wa\.me\/38344123456\?text=/);
  });
});
