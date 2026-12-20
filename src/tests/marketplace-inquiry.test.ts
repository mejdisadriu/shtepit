import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { resetEnvCache } from "@/lib/config/env";
import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import {
  clients,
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

let harness: TestDatabase;

const ORG = "org_inquiry";
const AGENT = "user_inquiry_agent";
const PROP = "00000000-0000-4000-8000-000000000201";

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

  await db.insert(users).values({ id: AGENT, name: "Listing Agent", email: "agent@example.com" });
  await db.insert(organizations).values({ id: ORG, name: "Inquiry Co", slug: "inquiry-co" });
  await db.insert(memberships).values({
    id: "mem_inquiry",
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
      title: "Inquiry Target",
      status: "active",
      transactionType: "sale",
      price: "200000",
      city: "Madrid",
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

describe("marketplace inquiry capture", () => {
  it("creates a marketplace client linked to the property", async () => {
    const result = await submitMarketplaceInquiry(
      {
        propertyId: PROP,
        name: "Buyer Pat",
        email: "buyer@example.com",
        phone: null,
        message: "Is a viewing possible?",
        website: "",
      },
      "203.0.113.10",
      harness.db as unknown as Database,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [client] = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(clients).where(eq(clients.id, result.clientId)),
    );

    expect(client?.source).toBe("marketplace");
    expect(client?.sourcePropertyId).toBe(PROP);
    expect(client?.assignedAgentId).toBe(AGENT);
    expect(client?.stage).toBe("new");

    const notes = await runInOrgContext(harness.db, ORG, async (tx) =>
      tx.select().from(notifications).where(eq(notifications.userId, AGENT)),
    );
    expect(notes.length).toBeGreaterThanOrEqual(1);
    expect(notes[0]?.type).toBe("marketplace_inquiry");
  });
});
