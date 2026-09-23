/**
 * CRM tenant isolation — clients, notes, tasks, and activities stay inside
 * their organization even when queries omit explicit filters.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { runInOrgContext } from "@/lib/db/tenant";
import { clients, memberships, notes, organizations, users } from "@/lib/db/schema";
import { createTestDatabase, testId, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

const ORG_A = "org_crm_a";
const ORG_B = "org_crm_b";
const USER_A = "user_crm_a";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values([
    { id: USER_A, name: "CRM Alpha", email: "crm-alpha@example.com" },
    { id: "user_crm_b", name: "CRM Beta", email: "crm-beta@example.com" },
  ]);

  await db.insert(organizations).values([
    { id: ORG_A, name: "CRM Alpha", slug: "crm-alpha" },
    { id: ORG_B, name: "CRM Beta", slug: "crm-beta" },
  ]);

  await db.insert(memberships).values([
    { id: "mem_crm_a", organizationId: ORG_A, userId: USER_A, role: "owner" },
    { id: "mem_crm_b", organizationId: ORG_B, userId: "user_crm_b", role: "owner" },
  ]);

  await db.insert(clients).values([
    {
      id: "00000000-0000-4000-8000-000000000001",
      organizationId: ORG_A,
      name: "Alpha Client",
      createdById: USER_A,
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      organizationId: ORG_B,
      name: "Beta Client",
      createdById: "user_crm_b",
    },
  ]);

  await db.insert(notes).values([
    {
      organizationId: ORG_A,
      clientId: "00000000-0000-4000-8000-000000000001",
      body: "Alpha note",
      authorUserId: USER_A,
    },
    {
      organizationId: ORG_B,
      clientId: "00000000-0000-4000-8000-000000000002",
      body: "Beta note",
      authorUserId: "user_crm_b",
    },
  ]);
});

afterAll(async () => {
  await harness?.close();
});

describe("CRM row-level security", () => {
  it("shows only this organization's clients", async () => {
    const rows = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(clients),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.name).toBe("Alpha Client");
  });

  it("hides another organization's notes even without a WHERE clause", async () => {
    const rows = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(notes),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.body).toBe("Alpha note");
  });

  it("rejects inserting a client for a different organization", async () => {
    await expect(
      runInOrgContext(harness.db, ORG_A, async (tx) =>
        tx.insert(clients).values({
          organizationId: ORG_B,
          name: testId("intruder"),
        }),
      ),
    ).rejects.toThrow();
  });

  it("rejects cross-organization note references at the database layer", async () => {
    await expect(
      runInOrgContext(harness.db, ORG_A, async (tx) =>
        tx.insert(notes).values({
          organizationId: ORG_A,
          clientId: "00000000-0000-4000-8000-000000000002",
          body: "Should fail FK",
          authorUserId: USER_A,
        }),
      ),
    ).rejects.toThrow();
  });
});
