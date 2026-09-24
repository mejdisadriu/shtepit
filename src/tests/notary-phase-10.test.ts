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
import {
  cancelNotaryAppointment,
  scheduleNotaryAppointment,
} from "@/lib/notary/mutations";
import { processNotaryAppointmentReminders } from "@/lib/notifications/notary-reminders";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import {
  clients,
  deals,
  memberships,
  notaryAppointments,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import type { Database } from "@/lib/db/client";

let harness: TestDatabase;

const ORG = "org_notary";
const AGENT = "user_notary_agent";
const CLIENT_ID = "00000000-0000-4000-8000-000000000501";
const PROP_ID = "00000000-0000-4000-8000-000000000502";
const DEAL_ID = "00000000-0000-4000-8000-000000000503";

function ctx(): OrgContext {
  return {
    user: { id: AGENT, name: "Agent", email: "agent@notary.test", emailVerified: true },
    organization: { id: ORG, name: "Notary Co", slug: "notary-co", logo: null },
    role: "owner",
    membershipId: "mem_notary",
  };
}

beforeAll(async () => {
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.SMTP_HOST;
  resetEnvCache();

  harness = await createTestDatabase();
  testDbRef.db = harness.db;
  const { db } = harness;

  await db.insert(users).values({ id: AGENT, name: "Agent", email: "agent@notary.test" });
  await db.insert(organizations).values({ id: ORG, name: "Notary Co", slug: "notary-co" });
  await db.insert(memberships).values({
    id: "mem_notary",
    organizationId: ORG,
    userId: AGENT,
    role: "owner",
  });

  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.insert(clients).values({
      id: CLIENT_ID,
      organizationId: ORG,
      name: "Buyer Notary",
      email: "buyer@notary.test",
      stage: "active",
      whatsappPhone: "+38344133001",
      whatsappConsentAt: new Date(),
      assignedAgentId: AGENT,
    });
    await tx.insert(properties).values({
      id: PROP_ID,
      organizationId: ORG,
      title: "Notary Test Flat",
      status: "active",
      transactionType: "sale",
      price: "100000",
      city: "Pristina",
      listingAgentId: AGENT,
      createdById: AGENT,
    });
    await tx.insert(deals).values({
      id: DEAL_ID,
      organizationId: ORG,
      clientId: CLIENT_ID,
      propertyId: PROP_ID,
      status: "under_contract",
      transactionType: "sale",
      assignedAgentId: AGENT,
      createdById: AGENT,
    });
  });

  await saveUserNotificationSettings(
    AGENT,
    {
      whatsappPhone: "+38344133002",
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

describe("notary appointments (Phase 10)", () => {
  it("schedules and writes WhatsApp dev outbox for client and agent", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const outboxWa = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxWa);
    } catch {
      // ignore
    }

    const appointmentAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    await scheduleNotaryAppointment(ctx(), DEAL_ID, {
      notaryName: "Notary Krasniqi",
      notaryAddress: "Rr. Nena Tereze 1, Pristina",
      appointmentAt,
      notes: "Bring ID",
    });

    const [row] = await harness.db
      .select()
      .from(notaryAppointments)
      .where(eq(notaryAppointments.dealId, DEAL_ID));
    expect(row?.status).toBe("scheduled");

    const raw = await readFile(outboxWa, "utf8");
    const entries = raw.trim().split("\n").map((l) => JSON.parse(l) as { to: string; text: string });
    expect(entries.some((e) => e.to === "+38344133001" && e.text.includes("Notary Krasniqi"))).toBe(true);
    expect(entries.some((e) => e.to === "+38344133002")).toBe(true);

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("sends reminder once in the reminder window", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NOTARY_REMINDER_HOURS_BEFORE", "24");
    resetEnvCache();

    const appointmentAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await harness.db
      .update(notaryAppointments)
      .set({ appointmentAt, reminderSentAt: null, status: "scheduled" })
      .where(eq(notaryAppointments.dealId, DEAL_ID));

    const first = await processNotaryAppointmentReminders({ graceMinutes: 60 });
    expect(first.notified).toBeGreaterThanOrEqual(1);

    const second = await processNotaryAppointmentReminders({ graceMinutes: 60 });
    expect(second.notified).toBe(0);

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("re-notifies on cancel", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const outboxWa = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxWa);
    } catch {
      // ignore
    }

    await harness.db.delete(notaryAppointments).where(eq(notaryAppointments.dealId, DEAL_ID));

    await scheduleNotaryAppointment(ctx(), DEAL_ID, {
      notaryName: "Notary Krasniqi",
      notaryAddress: "Rr. Nena Tereze 1, Pristina",
      appointmentAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      notes: "Bring ID",
    });

    const beforeLines = (await readFile(outboxWa, "utf8")).trim().split("\n").length;

    await cancelNotaryAppointment(ctx(), DEAL_ID);

    const raw = await readFile(outboxWa, "utf8");
    const lines = raw.trim().split("\n");
    expect(lines.length).toBeGreaterThan(beforeLines);
    const last = JSON.parse(lines[lines.length - 1]!) as { text: string };
    expect(last.text.toLowerCase()).toContain("cancelled");

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("isolates appointments by organization", async () => {
    const otherOrg = "org_notary_other";
    await harness.db.insert(organizations).values({ id: otherOrg, name: "Other", slug: "other" });

    const appt = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(notaryAppointments).where(eq(notaryAppointments.dealId, DEAL_ID)),
    );
    expect(appt.length).toBe(1);

    const isolated = await runInOrgContext(harness.db, otherOrg, async (tx) =>
      tx.select().from(notaryAppointments).where(eq(notaryAppointments.dealId, DEAL_ID)),
    );
    expect(isolated.length).toBe(0);
  });
});
