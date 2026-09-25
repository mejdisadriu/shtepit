/**
 * Manual QA checklist for Phase 20 (runs in CI via vitest when no live app DB).
 *
 * Mirrors the product verification steps: schedule, stage bump, conflict warning,
 * notifications outbox, and calendar range query.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";

const testDbRef: { db: import("./helpers/test-db").TestDatabase["db"] | null } = { db: null };

vi.mock("@/lib/db/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/client")>();
  return {
    ...actual,
    getDb: () => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return testDbRef.db as never;
    },
  };
});

vi.mock("@/lib/db/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/tenant")>();
  return {
    ...actual,
    withOrgContext: async <T>(
      organizationId: string,
      fn: (tx: import("@/lib/db/tenant").AppTransaction) => Promise<T>,
    ) => {
      if (!testDbRef.db) throw new Error("test db not ready");
      return actual.runInOrgContext(testDbRef.db as never, organizationId, fn as never);
    },
  };
});

import { resetEnvCache } from "@/lib/config/env";
import type { OrgContext } from "@/lib/authz/guards";
import { clients, memberships, organizations, properties, users } from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import { scheduleViewing } from "@/lib/viewings/mutations";
import { listViewingsInRange } from "@/lib/viewings/queries";
import { ViewingConflictConfirmationRequired } from "@/lib/viewings/errors";

let harness: TestDatabase;

const ORG = "org_manual_view";
const AGENT = "user_manual_agent";
const CLIENT = "00000000-0000-4000-8000-000000000701";
const PROP = "00000000-0000-4000-8000-000000000702";

function ctx(): OrgContext {
  return {
    user: { id: AGENT, name: "Manual Agent", email: "manual@view.test", emailVerified: true },
    organization: { id: ORG, name: "Manual Org", slug: "manual-org", logo: null },
    role: "owner",
    membershipId: "mem_manual",
  };
}

describe("Phase 20 manual verification (automated)", () => {
  beforeAll(async () => {
    harness = await createTestDatabase();
    testDbRef.db = harness.db;

    await harness.db.insert(users).values({ id: AGENT, name: "Manual Agent", email: "manual@view.test" });
    await harness.db.insert(organizations).values({ id: ORG, name: "Manual Org", slug: "manual-org" });
    await harness.db.insert(memberships).values({
      id: "mem_manual",
      organizationId: ORG,
      userId: AGENT,
      role: "owner",
    });

    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx.insert(clients).values({
        id: CLIENT,
        organizationId: ORG,
        name: "Manual Client",
        stage: "active",
        whatsappPhone: "+38344133999",
        whatsappConsentAt: new Date(),
        assignedAgentId: AGENT,
      });
      await tx.insert(properties).values({
        id: PROP,
        organizationId: ORG,
        title: "Manual Property",
        status: "active",
        transactionType: "sale",
        price: "120000",
        city: "Pristina",
        listingAgentId: AGENT,
        createdById: AGENT,
      });
    });
  });

  afterAll(async () => {
    await harness?.close();
  });

  it("client-profile flow: schedule → viewing stage → outbox → calendar grid data", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const outboxWa = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxWa);
    } catch {
      // ignore
    }

    const startsAt = new Date();
    startsAt.setDate(startsAt.getDate() + 2);
    startsAt.setHours(11, 0, 0, 0);

    await scheduleViewing(ctx(), {
      clientId: CLIENT,
      propertyId: PROP,
      assignedAgentId: AGENT,
      startsAt,
      durationMinutes: 30,
      notes: "Manual QA viewing",
      confirmDespiteConflicts: false,
    });

    const [clientRow] = await harness.db
      .select({ stage: clients.stage })
      .from(clients)
      .where(eq(clients.id, CLIENT));
    expect(clientRow?.stage).toBe("viewing");

    const raw = await readFile(outboxWa, "utf8");
    expect(raw).toMatch(/viewing scheduled/i);

    const weekStart = new Date(startsAt);
    weekStart.setDate(weekStart.getDate() - 3);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const calendarRows = await listViewingsInRange(ORG, "owner", AGENT, {
      from: weekStart,
      to: weekEnd,
    });
    expect(calendarRows.some((v) => v.clientName === "Manual Client")).toBe(true);

    await expect(
      scheduleViewing(ctx(), {
        clientId: CLIENT,
        propertyId: PROP,
        assignedAgentId: AGENT,
        startsAt: new Date(startsAt.getTime() + 10 * 60 * 1000),
        durationMinutes: 30,
        notes: null,
        confirmDespiteConflicts: false,
      }),
    ).rejects.toBeInstanceOf(ViewingConflictConfirmationRequired);

    vi.unstubAllEnvs();
    resetEnvCache();
  });
});
