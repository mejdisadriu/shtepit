import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import {
  countDevWhatsAppOutboxLines,
  readNewDevWhatsAppOutboxEntries,
} from "@/tests/helpers/live-dev-outbox";

import { resetEnvCache } from "@/lib/config/env";
import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import { maybeNotifyAgentWhatsApp } from "@/lib/whatsapp/dispatch";
import { sendWhatsAppMessage } from "@/lib/whatsapp/send";
import type { WhatsAppProvider } from "@/lib/whatsapp/types";
import {
  memberships,
  notifications,
  organizationMarketplaceSettings,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import type { Database } from "@/lib/db/client";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";

let harness: TestDatabase;

const ORG = "org_wa";
const AGENT = "user_wa_agent";
const PROP = "00000000-0000-4000-8000-000000000301";

class MockWhatsAppProvider implements WhatsAppProvider {
  readonly messages: { to: string; text?: string }[] = [];

  async sendMessage(input: { to: string; text?: string }) {
    this.messages.push({ to: input.to, text: input.text });
    return { id: "SM_mock", status: "queued" };
  }
}

beforeAll(async () => {
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.TWILIO_AUTH_TOKEN;
  delete process.env.TWILIO_WHATSAPP_FROM;
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.MAIL_FROM;
  resetEnvCache();

  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values({ id: AGENT, name: "WA Agent", email: "wa-agent@example.com" });
  await db.insert(organizations).values({ id: ORG, name: "WA Co", slug: "wa-co" });
  await db.insert(memberships).values({
    id: "mem_wa",
    organizationId: ORG,
    userId: AGENT,
    role: "owner",
  });

  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG,
      enabled: true,
    });
    await tx.insert(properties).values({
      id: PROP,
      organizationId: ORG,
      title: "WhatsApp Test Villa",
      status: "active",
      transactionType: "sale",
      price: "150000",
      city: "Pristina",
      marketplaceVisible: true,
      listingModerationStatus: "approved",
      listingAgentId: AGENT,
      publishedAt: new Date(),
      createdById: AGENT,
    });
  });
});

afterAll(async () => {
  await harness?.close();
});

describe("WhatsApp dispatch (Phase 9)", () => {
  beforeEach(async () => {
    await harness.db
      .update(users)
      .set({
        whatsappPhone: null,
        whatsappConsentAt: null,
        notificationPreferences: {
          marketplace_inquiry: false,
          deal_status_change: false,
          task_reminder: false,
        },
      })
      .where(eq(users.id, AGENT));
  });

  it("never sends without consent even when preference is on", async () => {
    await harness.db
      .update(users)
      .set({
        whatsappPhone: "+38344111222",
        notificationPreferences: {
          marketplace_inquiry: true,
          deal_status_change: false,
          task_reminder: false,
        },
      })
      .where(eq(users.id, AGENT));

    const result = await maybeNotifyAgentWhatsApp({
      userId: AGENT,
      event: "marketplace_inquiry",
      text: "Should not send",
      db: harness.db as unknown as Database,
    });

    expect(result).toEqual({ sent: false, reason: "no_consent" });
  });

  it("never sends when event preference is off", async () => {
    await saveUserNotificationSettings(
      AGENT,
      {
        whatsappPhone: "+38344111222",
        whatsappConsent: true,
        preferences: {
          marketplace_inquiry: false,
          deal_status_change: false,
          task_reminder: false,
        },
      },
      harness.db as unknown as Database,
    );

    const result = await maybeNotifyAgentWhatsApp({
      userId: AGENT,
      event: "marketplace_inquiry",
      text: "Should not send",
      db: harness.db as unknown as Database,
    });

    expect(result).toEqual({ sent: false, reason: "pref_off" });
  });

  it("uses mock provider when Twilio is configured", async () => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "AC_test");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "secret");
    vi.stubEnv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886");
    resetEnvCache();

    await saveUserNotificationSettings(
      AGENT,
      {
        whatsappPhone: "+38344111222",
        whatsappConsent: true,
        preferences: {
          marketplace_inquiry: true,
          deal_status_change: false,
          task_reminder: false,
        },
      },
      harness.db as unknown as Database,
    );

    const mock = new MockWhatsAppProvider();
    const result = await maybeNotifyAgentWhatsApp({
      userId: AGENT,
      event: "marketplace_inquiry",
      text: "Hello agent",
      provider: mock,
      db: harness.db as unknown as Database,
    });

    expect(result.sent).toBe(true);
    expect(mock.messages).toHaveLength(1);
    expect(mock.messages[0]?.to).toBe("+38344111222");
    expect(mock.messages[0]?.text).toBe("Hello agent");

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("writes dev outbox when Twilio is not configured", async () => {
    const outboxPath = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxPath);
    } catch {
      // ignore
    }

    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_WHATSAPP_FROM;

    const outboxBefore = await countDevWhatsAppOutboxLines();

    const delivery = await sendWhatsAppMessage({
      to: "+38344999888",
      text: "Dev outbox probe",
    });

    expect(delivery).toEqual({ delivered: false, reason: "not_configured" });

    const newEntries = await readNewDevWhatsAppOutboxEntries(outboxBefore);
    const entry = newEntries.find((e) => e.text === "Dev outbox probe");
    expect(entry).toBeTruthy();
    expect(entry!.to).toBe("+38344999888");

    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("marketplace inquiry triggers WhatsApp when agent opted in", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();
    delete process.env.TWILIO_ACCOUNT_SID;

    await saveUserNotificationSettings(
      AGENT,
      {
        whatsappPhone: "+38344111222",
        whatsappConsent: true,
        preferences: {
          marketplace_inquiry: true,
          deal_status_change: false,
          task_reminder: false,
        },
      },
      harness.db as unknown as Database,
    );

    const outboxPath = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxPath);
    } catch {
      // ignore
    }

    const result = await submitMarketplaceInquiry(
      {
        propertyId: PROP,
        name: "Buyer WhatsApp",
        email: "buyer-wa@example.com",
        phone: null,
        message: "Interested via WhatsApp test",
        website: "",
      },
      "203.0.113.55",
      harness.db as unknown as Database,
    );

    expect(result.ok).toBe(true);

    const notes = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(notifications).where(eq(notifications.userId, AGENT)),
    );
    expect(notes.some((n) => n.type === "marketplace_inquiry")).toBe(true);

    const raw = await readFile(outboxPath, "utf8");
    const entry = JSON.parse(raw.trim().split("\n").pop()!) as { text: string; to: string };
    expect(entry.to).toBe("+38344111222");
    expect(entry.text).toContain("Buyer WhatsApp");
    expect(entry.text).toContain("WhatsApp Test Villa");

    vi.unstubAllEnvs();
    resetEnvCache();
  });
});
