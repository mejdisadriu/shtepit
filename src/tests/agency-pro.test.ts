import { describe, expect, it } from "vitest";

import { evaluatePublishReadiness } from "@/lib/agency/publish-readiness";
import { hashPortalToken, isPortalLinkExpired, portalLinkExpiresAt } from "@/lib/agency/tokens";
import { buildViewingIcsEvent } from "@/lib/agency/viewing-ics";
import { viewingIcsHref } from "@/lib/viewings/ics-link";
import { renderDocumentTemplate } from "@/lib/agency/document-render";

describe("publish readiness", () => {
  it("requires core listing fields before marketplace publish", () => {
    const result = evaluatePublishReadiness({
      title: "Apartment",
      status: "draft",
      price: "95000",
      city: "Prishtina",
      description: "A".repeat(40),
      mediaCount: 2,
      orgMarketplaceEnabled: true,
      marketplaceVisible: true,
      listingAgentId: null,
    });
    expect(result.ready).toBe(false);
    expect(result.items.find((i) => i.key === "status")?.ok).toBe(false);
    expect(result.items.find((i) => i.key === "agent")?.ok).toBe(false);
  });

  it("marks ready when blocking checks pass", () => {
    const result = evaluatePublishReadiness({
      title: "Apartment",
      status: "active",
      price: 120000,
      city: "Peja",
      description: "Bright two-bedroom near the center with parking.",
      mediaCount: 1,
      orgMarketplaceEnabled: true,
      marketplaceVisible: true,
      listingAgentId: "agent-1",
    });
    expect(result.ready).toBe(true);
    expect(result.score).toBe(100);
  });
});

describe("portal tokens", () => {
  it("hashes deterministically per purpose", () => {
    const a = hashPortalToken("tok", "secret", "owner");
    const b = hashPortalToken("tok", "secret", "shortlist");
    expect(a).not.toBe(b);
    expect(hashPortalToken("tok", "secret", "owner")).toBe(a);
  });

  it("detects expiry", () => {
    const past = new Date(Date.now() - 1000);
    expect(isPortalLinkExpired(past)).toBe(true);
    expect(isPortalLinkExpired(portalLinkExpiresAt())).toBe(false);
    expect(isPortalLinkExpired(null)).toBe(false);
  });
});

describe("document templates", () => {
  it("substitutes variables", () => {
    const out = renderDocumentTemplate("Hello {{clientName}}", { clientName: "Arben" });
    expect(out).toBe("Hello Arben");
  });
});

describe("viewing ICS link", () => {
  it("builds api path", () => {
    expect(viewingIcsHref("my-agency", "abc-123")).toBe(
      "/api/my-agency/viewings/abc-123/ics",
    );
  });
});

describe("viewing ICS", () => {
  it("emits a valid calendar payload", () => {
    const ics = buildViewingIcsEvent({
      uid: "test@nexa",
      title: "Viewing",
      description: "Notes",
      location: "Prishtina",
      start: new Date("2026-04-01T08:00:00.000Z"),
      end: new Date("2026-04-01T08:30:00.000Z"),
      organizerEmail: "agent@example.com",
      organizerName: "Agent",
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:Viewing");
    expect(ics).toContain("END:VEVENT");
  });
});
