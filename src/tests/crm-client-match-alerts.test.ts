import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";

import { resetEnvCache } from "@/lib/config/env";
import { maybeNotifySavedSearchAlertsOnEligibilityChange } from "@/lib/marketplace/public-eligibility";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import {
  clients,
  crmClientMatchAlerts,
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  propertyClientMatches,
  users,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { createTestDatabase, type TestDatabase } from "./helpers/test-db";
import type { Database } from "@/lib/db/client";

let harness: TestDatabase;

const ORG = "org_crm_wa";
const AGENT = "user_crm_wa_agent";
const PROP = "00000000-0000-4000-8000-000000000401";
const CLIENT = "00000000-0000-4000-8000-000000000402";

beforeAll(async () => {
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.TWILIO_AUTH_TOKEN;
  delete process.env.TWILIO_WHATSAPP_FROM;
  delete process.env.SMTP_HOST;
  resetEnvCache();

  harness = await createTestDatabase();
  const { db } = harness;

  await db.insert(users).values({ id: AGENT, name: "Match Agent", email: "agent@crm-wa.test" });
  await db.insert(organizations).values({ id: ORG, name: "CRM WA Co", slug: "crm-wa-co" });
  await db.insert(memberships).values({
    id: "mem_crm_wa",
    organizationId: ORG,
    userId: AGENT,
    role: "owner",
  });

  await runInOrgContext(harness.db, ORG, async (tx) => {
    await tx.insert(organizationMarketplaceSettings).values({
      organizationId: ORG,
      enabled: true,
    });
    await tx.insert(clients).values({
      id: CLIENT,
      organizationId: ORG,
      name: "Match Client",
      stage: "qualified",
      desiredTransactionType: "rent",
      budgetMin: "300",
      budgetMax: "500",
      budgetCurrency: "EUR",
      preferredLocations: ["Pristina"],
      propertyTypes: ["apartment"],
      bedroomsMin: 2,
      assignedAgentId: AGENT,
      whatsappPhone: "+38344122001",
      whatsappConsentAt: new Date(),
    });
    await tx.insert(properties).values({
      id: PROP,
      organizationId: ORG,
      title: "CRM Match Apartment",
      status: "active",
      transactionType: "rent",
      price: "400",
      currency: "EUR",
      city: "Pristina",
      propertyType: "apartment",
      bedrooms: 2,
      marketplaceVisible: false,
      listingModerationStatus: "approved",
      listingAgentId: AGENT,
      createdById: AGENT,
      publishedAt: new Date(),
    });
    await tx.insert(propertyClientMatches).values({
      organizationId: ORG,
      propertyId: PROP,
      clientId: CLIENT,
      score: "85",
      hardPass: true,
      algorithmVersion: "hybrid-v1",
      explanation: { score: 85, hardPass: true },
      semanticStatus: "not_configured",
    });
  });

  await saveUserNotificationSettings(
    AGENT,
    {
      whatsappPhone: "+38344122002",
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

describe("CRM client match WhatsApp alerts", () => {
  it("notifies client and assigned agent on newly eligible property", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();

    const outboxPath = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    try {
      await unlink(outboxPath);
    } catch {
      // ignore
    }

    await runInOrgContext(harness.db, ORG, async (tx) => {
      await tx
        .update(properties)
        .set({ marketplaceVisible: true })
        .where(eq(properties.id, PROP));
    });

    const before = {
      status: "active",
      marketplaceVisible: false,
      orgMarketplaceEnabled: true,
      listingModerationStatus: "approved",
      agencyStatus: "active",
    };
    const after = {
      status: "active",
      marketplaceVisible: true,
      orgMarketplaceEnabled: true,
      listingModerationStatus: "approved",
      agencyStatus: "active",
    };

    await maybeNotifySavedSearchAlertsOnEligibilityChange(
      ORG,
      PROP,
      before,
      after,
      harness.db as unknown as Database,
    );

    const alerts = await harness.db
      .select()
      .from(crmClientMatchAlerts)
      .where(eq(crmClientMatchAlerts.propertyId, PROP));
    expect(alerts.length).toBe(1);
    expect(alerts[0]?.clientNotified).toBe(true);
    expect(alerts[0]?.agentNotified).toBe(true);

    const raw = await readFile(outboxPath, "utf8");
    const entries = raw
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as { to: string; text: string });

    expect(entries.some((e) => e.to === "+38344122001" && e.text.includes("Match Client"))).toBe(
      true,
    );
    expect(
      entries.some((e) => e.to === "+38344122002" && e.text.includes("Client WhatsApp: sent")),
    ).toBe(true);

    vi.unstubAllEnvs();
    resetEnvCache();
  });
});
