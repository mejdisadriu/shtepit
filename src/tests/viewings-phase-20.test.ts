import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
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
import { canDeleteViewing, canUpdateViewing } from "@/lib/viewings/authorization";
import { findViewingConflicts, intervalsOverlap } from "@/lib/viewings/conflicts";
import { ViewingConflictConfirmationRequired } from "@/lib/viewings/errors";
import {
  cancelViewing,
  scheduleViewing,
} from "@/lib/viewings/mutations";
import { processViewingReminders } from "@/lib/notifications/viewing-reminders";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import {
  clients,
  memberships,
  organizations,
  properties,
  users,
  viewings,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import type { Database } from "@/lib/db/client";

let harness: TestDatabase;

const ORG_A = "org_view_a";
const ORG_B = "org_view_b";
const AGENT_A = "user_view_agent_a";
const AGENT_B = "user_view_agent_b";
const MANAGER = "user_view_manager";
const CLIENT_ACTIVE = "00000000-0000-4000-8000-000000000601";
const CLIENT_OFFER = "00000000-0000-4000-8000-000000000602";
const CLIENT_B = "00000000-0000-4000-8000-000000000603";
const PROP_A = "00000000-0000-4000-8000-000000000611";
const PROP_B = "00000000-0000-4000-8000-000000000612";
const PROP_ORG_B = "00000000-0000-4000-8000-000000000613";

function ctx(userId: string, role: OrgContext["role"], orgId = ORG_A, slug = "view-a"): OrgContext {
  return {
    user: { id: userId, name: userId, email: `${userId}@test`, emailVerified: true },
    organization: { id: orgId, name: "View Co", slug, logo: null },
    role,
    membershipId: `mem_${userId}`,
  };
}

beforeAll(async () => {
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.SMTP_HOST;
  resetEnvCache();

  harness = await createTestDatabase();
  testDbRef.db = harness.db;

  await harness.db.insert(users).values([
    { id: AGENT_A, name: "Agent A", email: "a@view.test" },
    { id: AGENT_B, name: "Agent B", email: "b@view.test" },
    { id: MANAGER, name: "Manager", email: "mgr@view.test" },
  ]);

  await harness.db.insert(organizations).values([
    { id: ORG_A, name: "View A", slug: "view-a" },
    { id: ORG_B, name: "View B", slug: "view-b" },
  ]);

  await harness.db.insert(memberships).values([
    { id: "mem_a", organizationId: ORG_A, userId: AGENT_A, role: "agent" },
    { id: "mem_b", organizationId: ORG_A, userId: AGENT_B, role: "agent" },
    { id: "mem_mgr", organizationId: ORG_A, userId: MANAGER, role: "manager" },
    { id: "mem_b_org", organizationId: ORG_B, userId: AGENT_A, role: "owner" },
  ]);

  await runInOrgContext(harness.db, ORG_A, async (tx) => {
    await tx.insert(clients).values([
      {
        id: CLIENT_ACTIVE,
        organizationId: ORG_A,
        name: "Active Buyer",
        email: "active@view.test",
        stage: "active",
        whatsappPhone: "+38344133101",
        whatsappConsentAt: new Date(),
        assignedAgentId: AGENT_A,
      },
      {
        id: CLIENT_OFFER,
        organizationId: ORG_A,
        name: "Offer Buyer",
        email: "offer@view.test",
        stage: "offer",
        assignedAgentId: AGENT_A,
      },
    ]);
    await tx.insert(properties).values([
      {
        id: PROP_A,
        organizationId: ORG_A,
        title: "Flat A",
        status: "active",
        transactionType: "sale",
        price: "90000",
        city: "Pristina",
        listingAgentId: AGENT_A,
        createdById: AGENT_A,
      },
      {
        id: PROP_B,
        organizationId: ORG_A,
        title: "Flat B",
        status: "active",
        transactionType: "sale",
        price: "95000",
        city: "Pristina",
        listingAgentId: AGENT_B,
        createdById: AGENT_B,
      },
    ]);
  });

  await runInOrgContext(harness.db, ORG_B, async (tx) => {
    await tx.insert(clients).values({
      id: CLIENT_B,
      organizationId: ORG_B,
      name: "Org B Client",
      stage: "active",
      assignedAgentId: AGENT_A,
    });
    await tx.insert(properties).values({
      id: PROP_ORG_B,
      organizationId: ORG_B,
      title: "Org B Flat",
      status: "active",
      transactionType: "sale",
      price: "80000",
      city: "Peja",
      listingAgentId: AGENT_A,
      createdById: AGENT_A,
    });
  });

  await saveUserNotificationSettings(
    AGENT_A,
    {
      whatsappPhone: "+38344133102",
      whatsappConsent: true,
      preferences: {
        marketplace_inquiry: false,
        deal_status_change: false,
        task_reminder: false,
      },
    },
    harness.db as unknown as Database,
  );
});

afterAll(async () => {
  await harness?.close();
});

describe("viewing conflict detection", () => {
  it("detects overlapping intervals", () => {
    const start = new Date("2026-06-01T10:00:00Z");
    expect(intervalsOverlap(start, 30, new Date("2026-06-01T10:15:00Z"), 30)).toBe(true);
    expect(intervalsOverlap(start, 30, new Date("2026-06-01T10:30:00Z"), 30)).toBe(false);
  });

  it("finds agent and property conflicts among active viewings", () => {
    const start = new Date("2026-06-01T10:00:00Z");
    const existing = [
      {
        id: "v1",
        startsAt: start,
        durationMinutes: 30,
        status: "scheduled" as const,
        assignedAgentId: AGENT_A,
        propertyId: PROP_A,
        clientName: "Alice",
        propertyTitle: "Flat A",
      },
    ];
    const conflicts = findViewingConflicts(
      {
        startsAt: new Date("2026-06-01T10:15:00Z"),
        durationMinutes: 30,
        assignedAgentId: AGENT_A,
        propertyId: PROP_B,
      },
      existing,
    );
    expect(conflicts.some((c) => c.kind === "agent")).toBe(true);
    expect(conflicts.some((c) => c.kind === "property")).toBe(false);
  });
});

describe("viewings (Phase 20)", () => {
  it("schedules, advances stage from active, and writes WhatsApp outbox", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const outboxWa = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxWa);
    } catch {
      // ignore
    }

    const startsAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const { viewingId } = await scheduleViewing(ctx(AGENT_A, "agent"), {
      clientId: CLIENT_ACTIVE,
      propertyId: PROP_A,
      assignedAgentId: AGENT_A,
      startsAt,
      durationMinutes: 30,
      notes: null,
      confirmDespiteConflicts: false,
    });

    expect(viewingId).toBeTruthy();

    const [clientRow] = await harness.db
      .select({ stage: clients.stage })
      .from(clients)
      .where(eq(clients.id, CLIENT_ACTIVE));
    expect(clientRow?.stage).toBe("viewing");

    const raw = await readFile(outboxWa, "utf8");
    const entries = raw.trim().split("\n").map((l) => JSON.parse(l) as { to: string; text: string });
    expect(entries.some((e) => e.to === "+38344133101" && e.text.includes("viewing"))).toBe(true);
    expect(entries.some((e) => e.to === "+38344133102")).toBe(true);

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("does not move offer-stage client backward to viewing", async () => {
    const startsAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

    await scheduleViewing(ctx(AGENT_A, "agent"), {
      clientId: CLIENT_OFFER,
      propertyId: PROP_B,
      assignedAgentId: AGENT_A,
      startsAt,
      durationMinutes: 30,
      notes: null,
      confirmDespiteConflicts: false,
    });

    const [clientRow] = await harness.db
      .select({ stage: clients.stage })
      .from(clients)
      .where(eq(clients.id, CLIENT_OFFER));
    expect(clientRow?.stage).toBe("offer");
  });

  it("requires confirmation when agent double-booked", async () => {
    const [existing] = await harness.db
      .select({ startsAt: viewings.startsAt })
      .from(viewings)
      .where(eq(viewings.assignedAgentId, AGENT_A))
      .limit(1);
    expect(existing).toBeTruthy();

    const startsAt = new Date(existing!.startsAt.getTime() + 15 * 60 * 1000);

    await expect(
      scheduleViewing(ctx(AGENT_A, "agent"), {
        clientId: CLIENT_OFFER,
        propertyId: PROP_B,
        assignedAgentId: AGENT_A,
        startsAt,
        durationMinutes: 30,
        notes: null,
        confirmDespiteConflicts: false,
      }),
    ).rejects.toBeInstanceOf(ViewingConflictConfirmationRequired);

    await scheduleViewing(ctx(AGENT_A, "agent"), {
      clientId: CLIENT_OFFER,
      propertyId: PROP_B,
      assignedAgentId: AGENT_A,
      startsAt,
      durationMinutes: 30,
      notes: null,
      confirmDespiteConflicts: true,
    });

    const rows = await harness.db
      .select()
      .from(viewings)
      .where(and(eq(viewings.organizationId, ORG_A), eq(viewings.clientId, CLIENT_OFFER)));
    expect(rows.length).toBeGreaterThanOrEqual(1);
  });

  it("re-notifies on cancel", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const [row] = await harness.db
      .select()
      .from(viewings)
      .where(eq(viewings.clientId, CLIENT_ACTIVE))
      .limit(1);

    expect(row).toBeTruthy();
    await cancelViewing(ctx(AGENT_A, "agent"), row!.id);

    const outboxWa = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    const raw = await readFile(outboxWa, "utf8");
    expect(raw).toContain("cancelled");

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("sends viewing reminder once in the 2h window", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VIEWING_REMINDER_HOURS_BEFORE", "2");
    resetEnvCache();

    const startsAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const [row] = await harness.db.select().from(viewings).limit(1);
    if (row) {
      await harness.db
        .update(viewings)
        .set({ startsAt, reminderSentAt: null, status: "scheduled" })
        .where(eq(viewings.id, row.id));
    }

    const first = await processViewingReminders({ graceMinutes: 60 });
    expect(first.notified).toBeGreaterThanOrEqual(1);

    const second = await processViewingReminders({ graceMinutes: 60 });
    expect(second.notified).toBe(0);

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("enforces permission boundaries", () => {
    expect(canDeleteViewing("agent")).toBe(false);
    expect(canDeleteViewing("admin")).toBe(true);
    expect(
      canUpdateViewing("agent", AGENT_A, { assignedAgentId: AGENT_B }),
    ).toBe(false);
    expect(
      canUpdateViewing("manager", MANAGER, { assignedAgentId: AGENT_B }),
    ).toBe(true);
  });

  it("isolates organizations on read via tenant context", async () => {
    await expect(
      scheduleViewing(ctx(AGENT_A, "owner", ORG_B, "view-b"), {
        clientId: CLIENT_ACTIVE,
        propertyId: PROP_A,
        assignedAgentId: AGENT_A,
        startsAt: new Date(Date.now() + 120 * 60 * 60 * 1000),
        durationMinutes: 30,
        notes: null,
        confirmDespiteConflicts: false,
      }),
    ).rejects.toThrow(/not found|NotFound/i);
  });
});
