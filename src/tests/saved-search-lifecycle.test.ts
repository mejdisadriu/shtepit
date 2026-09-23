import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import type { Database } from "@/lib/db/client";
import {
  activateSavedSearchForTest,
  confirmSavedSearchByToken,
  createPendingSavedSearchForTest,
  createSignedUnsubscribeToken,
  unsubscribeSavedSearchByToken,
} from "@/lib/marketplace/saved-searches";
import { marketplaceSavedSearches } from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

beforeAll(async () => {
  harness = await createTestDatabase();
});

afterAll(async () => {
  await harness?.close();
});

describe("saved search lifecycle", () => {
  it("confirms a pending search with a valid token", async () => {
    const db = harness.db as unknown as Database;
    const { id, confirmToken } = await createPendingSavedSearchForTest(db, {
      email: "alerts@example.com",
      desiredTransactionType: "sale",
      budgetMin: "200000",
      budgetMax: "400000",
      budgetCurrency: "EUR",
      preferredLocations: ["Lisbon"],
      propertyTypes: ["apartment"],
      bedroomsMin: 2,
      bedroomsMax: null,
      requirements: null,
      website: "",
    });

    const result = await confirmSavedSearchByToken(confirmToken, db);
    expect(result.ok).toBe(true);

    const [row] = await db
      .select()
      .from(marketplaceSavedSearches)
      .where(eq(marketplaceSavedSearches.id, id));
    expect(row?.status).toBe("active");
    expect(row?.confirmedAt).toBeTruthy();
  });

  it("rejects expired confirmation tokens", async () => {
    const db = harness.db as unknown as Database;
    const { id, confirmToken } = await createPendingSavedSearchForTest(db, {
      email: "expired@example.com",
      desiredTransactionType: null,
      budgetMin: null,
      budgetMax: null,
      budgetCurrency: "EUR",
      preferredLocations: [],
      propertyTypes: [],
      bedroomsMin: null,
      bedroomsMax: null,
      requirements: null,
      website: "",
    });

    await db
      .update(marketplaceSavedSearches)
      .set({ confirmExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(marketplaceSavedSearches.id, id));

    const result = await confirmSavedSearchByToken(confirmToken, db);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("expired");
  });

  it("unsubscribes with manage token and signed token", async () => {
    const db = harness.db as unknown as Database;
    const { id, manageToken } = await createPendingSavedSearchForTest(db, {
      email: "unsub@example.com",
      desiredTransactionType: null,
      budgetMin: null,
      budgetMax: null,
      budgetCurrency: "EUR",
      preferredLocations: [],
      propertyTypes: [],
      bedroomsMin: null,
      bedroomsMax: null,
      requirements: null,
      website: "",
    });

    await activateSavedSearchForTest(db, id);

    expect((await unsubscribeSavedSearchByToken(manageToken, db)).ok).toBe(true);

    const { id: id2 } = await createPendingSavedSearchForTest(db, {
      email: "signed@example.com",
      desiredTransactionType: null,
      budgetMin: null,
      budgetMax: null,
      budgetCurrency: "EUR",
      preferredLocations: [],
      propertyTypes: [],
      bedroomsMin: null,
      bedroomsMax: null,
      requirements: null,
      website: "",
    });
    await activateSavedSearchForTest(db, id2);
    const signed = createSignedUnsubscribeToken(id2);
    expect((await unsubscribeSavedSearchByToken(signed, db)).ok).toBe(true);
  });
});
