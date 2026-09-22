/**
 * Proof that organizations cannot see each other's data.
 *
 * These tests run against real PostgreSQL with the real migrations and the
 * real tenant wrapper. If they ever fail, tenant isolation is broken and no
 * other failing test matters as much.
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { runInOrgContext } from "@/lib/db/tenant";
import { auditLogs, memberships, organizations, users } from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";

let harness: TestDatabase;

/** Drizzle wraps driver errors, so assertions look at the whole chain. */
function causeChain(error: unknown): string {
  const messages: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    messages.push(current.message);
    current = current.cause;
  }
  return messages.join(" | ");
}

const ORG_A = "org_alpha";
const ORG_B = "org_beta";
const USER_A = "user_alpha";
const USER_B = "user_beta";

beforeAll(async () => {
  harness = await createTestDatabase();
  const { db } = harness;

  // Seeded through the privileged connection, which owns the tables and so
  // bypasses row-level security — the same path the identity layer uses.
  await db.insert(users).values([
    { id: USER_A, name: "Alpha Agent", email: "alpha@example.com" },
    { id: USER_B, name: "Beta Agent", email: "beta@example.com" },
  ]);

  await db.insert(organizations).values([
    { id: ORG_A, name: "Alpha Realty", slug: "alpha-realty" },
    { id: ORG_B, name: "Beta Properties", slug: "beta-properties" },
  ]);

  await db.insert(memberships).values([
    { id: "mem_a", organizationId: ORG_A, userId: USER_A, role: "owner" },
    { id: "mem_b", organizationId: ORG_B, userId: USER_B, role: "owner" },
  ]);

  await db.insert(auditLogs).values([
    {
      organizationId: ORG_A,
      actorUserId: USER_A,
      action: "organization.created",
      resourceType: "organization",
      resourceId: ORG_A,
    },
    {
      organizationId: ORG_B,
      actorUserId: USER_B,
      action: "organization.created",
      resourceType: "organization",
      resourceId: ORG_B,
    },
  ]);
});

afterAll(async () => {
  await harness?.close();
});

describe("row-level security", () => {
  it("shows an organization only its own memberships", async () => {
    const rows = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(memberships),
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]!.organizationId).toBe(ORG_A);
  });

  it("hides other organizations entirely", async () => {
    const rows = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(organizations),
    );

    expect(rows.map((row) => row.id)).toEqual([ORG_A]);
  });

  it("hides audit entries belonging to another organization", async () => {
    const rows = await runInOrgContext(harness.db, ORG_B, async (tx) =>
      tx.select().from(auditLogs),
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]!.organizationId).toBe(ORG_B);
  });

  it("exposes a user only through a shared membership", async () => {
    const visibleToA = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(users),
    );

    expect(visibleToA.map((row) => row.id)).toEqual([USER_A]);
  });

  it("returns nothing when a query forgets its organization filter", async () => {
    // The whole point of enforcing isolation in the database: this query has
    // no WHERE clause at all and still cannot cross a tenant boundary.
    const rows = await runInOrgContext(harness.db, ORG_B, async (tx) =>
      tx.select().from(memberships),
    );

    expect(rows.every((row) => row.organizationId === ORG_B)).toBe(true);
  });

  it("refuses to write a row into another organization", async () => {
    await expect(
      runInOrgContext(harness.db, ORG_A, async (tx) =>
        tx.insert(memberships).values({
          id: "mem_smuggled",
          organizationId: ORG_B,
          userId: USER_A,
          role: "owner",
        }),
      ),
    ).rejects.toThrow();
  });

  it("refuses to update a row belonging to another organization", async () => {
    const updated = await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx
        .update(organizations)
        .set({ name: "Hijacked" })
        .where(sql`id = ${ORG_B}`)
        .returning(),
    );

    expect(updated).toHaveLength(0);

    const [beta] = await harness.db
      .select()
      .from(organizations)
      .where(sql`id = ${ORG_B}`);
    expect(beta!.name).toBe("Beta Properties");
  });

  it("sees nothing when no organization scope is set", async () => {
    const rows = await harness.db.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL ROLE nexa_app`);
      return tx.select().from(memberships);
    });

    expect(rows).toEqual([]);
  });

  it("denies the tenant role any access to credential tables", async () => {
    const error = await harness.db
      .transaction(async (tx) => {
        await tx.execute(sql`SET LOCAL ROLE nexa_app`);
        return tx.execute(sql`SELECT * FROM sessions`);
      })
      .then(
        () => null,
        (caught: unknown) => caught,
      );

    expect(error).not.toBeNull();
    expect(causeChain(error)).toMatch(/permission denied/i);
  });

  it("restores full privileges after the scoped transaction ends", async () => {
    await runInOrgContext(harness.db, ORG_A, async (tx) =>
      tx.select().from(memberships),
    );

    const all = await harness.db.select().from(organizations);
    expect(all).toHaveLength(2);
  });
});
