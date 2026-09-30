/**
 * Guest private listings — submit without login, confirm by email, publish as Private.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import {
  confirmGuestListingByToken,
  createPendingGuestListingForTest,
  loadGuestListingByManageToken,
  revokeGuestListingByManageToken,
} from "@/lib/marketplace/guest-listings";
import { searchPublicListings } from "@/lib/marketplace/queries";
import {
  guestPropertyListings,
  organizationMarketplaceSettings,
  organizations,
  properties,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/client";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

beforeAll(async () => {
  harness = await createTestDatabase();
});

afterAll(async () => {
  await harness?.close();
});

const sampleInput = {
  contactName: "Arben Krasniqi",
  contactEmail: "arben.private@example.com",
  contactPhone: "+38344111222",
  whatsappPhone: "+38344111222" as string | null,
  title: "Sunny flat in Prishtina",
  transactionType: "sale" as const,
  price: "125000",
  currency: "EUR",
  addressLine1: "Rruga B",
  city: "Prishtina",
  neighborhood: "Ulpiana",
  country: "Kosovo",
  propertyType: "apartment" as const,
  bedrooms: 2,
  bathrooms: "1",
  sizeSqm: "78",
  floor: 3,
  furnished: false,
  amenities: ["balcony" as const],
  description: "Bright apartment near the park.",
  website: "",
};

describe("guest private listings", () => {
  it("publishes a private marketplace listing after email confirmation", async () => {
    const { confirmToken } = await createPendingGuestListingForTest(
      harness.db as unknown as Database,
      sampleInput,
    );

    const confirmed = await confirmGuestListingByToken(
      confirmToken,
      harness.db as unknown as Database,
    );
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;

    const [org] = await harness.db
      .select()
      .from(organizations)
      .where(eq(organizations.id, (
        await harness.db
          .select({ organizationId: guestPropertyListings.organizationId })
          .from(guestPropertyListings)
          .where(eq(guestPropertyListings.propertyId, confirmed.propertyId))
          .limit(1)
      )[0]!.organizationId!))
      .limit(1);

    expect(org?.name).toBe("Arben Krasniqi");

    const [settings] = await harness.db
      .select()
      .from(organizationMarketplaceSettings)
      .where(eq(organizationMarketplaceSettings.organizationId, org!.id))
      .limit(1);

    expect(settings?.enabled).toBe(true);
    expect(settings?.showAgencyName).toBe(false);
    expect(settings?.publicContactEmail).toBe("arben.private@example.com");

    const [property] = await harness.db
      .select()
      .from(properties)
      .where(eq(properties.id, confirmed.propertyId))
      .limit(1);

    expect(property?.status).toBe("active");
    expect(property?.marketplaceVisible).toBe(true);
    expect(property?.city).toBe("Prishtina");

    const result = await searchPublicListings(
      {
        q: "Sunny flat",
        sort: "relevance",
        dir: "desc",
        page: 1,
        pageSize: 12,
        view: "grid",
      },
      harness.db as unknown as Database,
    );

    expect(result.items.some((item) => item.id === confirmed.propertyId)).toBe(true);
    const card = result.items.find((item) => item.id === confirmed.propertyId)!;
    expect(card.agency.showName).toBe(false);
    expect(card.agency.name).toBeNull();
  });

  it("allows manage-token revoke to hide the listing", async () => {
    const { confirmToken } = await createPendingGuestListingForTest(
      harness.db as unknown as Database,
      {
        ...sampleInput,
        contactEmail: "revoke.private@example.com",
        title: "Villa to revoke",
      },
    );

    const confirmed = await confirmGuestListingByToken(
      confirmToken,
      harness.db as unknown as Database,
    );
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;

    const manageToken = confirmed.manageUrl.split("token=")[1]!;
    const manage = await loadGuestListingByManageToken(
      decodeURIComponent(manageToken),
      harness.db as unknown as Database,
    );
    expect(manage.ok).toBe(true);

    const revoked = await revokeGuestListingByManageToken(
      decodeURIComponent(manageToken),
      harness.db as unknown as Database,
    );
    expect(revoked.ok).toBe(true);

    const result = await searchPublicListings(
      {
        q: "Villa to revoke",
        sort: "relevance",
        dir: "desc",
        page: 1,
        pageSize: 12,
        view: "grid",
      },
      harness.db as unknown as Database,
    );
    expect(result.items.some((item) => item.id === confirmed.propertyId)).toBe(false);
  });
});
