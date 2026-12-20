import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { users, marketplaceSavedSearches } from "@/lib/db/schema";
import {
  createAccountSavedSearch,
  listAccountSavedSearches,
  unsubscribeAccountSavedSearch,
} from "@/lib/marketplace/account-saved-searches";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;
const USER = "user_acct_ss";

beforeAll(async () => {
  harness = await createTestDatabase();
  await harness.db.insert(users).values({
    id: USER,
    name: "Buyer",
    email: "buyer-saved@test.com",
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("account saved searches", () => {
  it("creates active search linked to user without guest confirm", async () => {
    const result = await createAccountSavedSearch(
      USER,
      "buyer-saved@test.com",
      {
        email: "buyer-saved@test.com",
        desiredTransactionType: "rent",
        budgetMin: "300",
        budgetMax: "800",
        budgetCurrency: "EUR",
        preferredLocations: ["Prishtina"],
        propertyTypes: ["apartment"],
        bedroomsMin: 2,
        bedroomsMax: null,
        requirements: null,
        website: "",
      },
      harness.db as never,
    );
    expect(result.ok).toBe(true);

    const rows = await listAccountSavedSearches(USER, harness.db as never);
    expect(rows.length).toBe(1);
    expect(rows[0]?.status).toBe("active");
    expect(rows[0]?.criteria.desiredTransactionType).toBe("rent");

    const unsub = await unsubscribeAccountSavedSearch(USER, rows[0]!.id, harness.db as never);
    expect(unsub).toBe(true);
    const after = await listAccountSavedSearches(USER, harness.db as never);
    expect(after.length).toBe(0);
  });
});