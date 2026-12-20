/**
 * Live CRM client match WhatsApp verification.
 *
 *   pnpm verify:crm-match-whatsapp-workflow
 */
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/db/client";
import { maybeNotifySavedSearchAlertsOnEligibilityChange } from "@/lib/marketplace/public-eligibility";
import { regenerateMatchesForProperty } from "@/lib/matching/service";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import {
  clients,
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  schema,
} from "@/lib/db/schema";
import { parseRole } from "@/lib/authz/roles";
import {
  countDevWhatsAppOutboxLines,
  readNewDevWhatsAppOutboxEntries,
} from "@/tests/helpers/live-dev-outbox";
import { useLiveDevOutboxEnv } from "@/tests/helpers/live-test-env";

const ORG_SLUG = process.env.VERIFY_CRM_WA_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live CRM match WhatsApp workflow", () => {
  it("writes client and agent WhatsApp outbox lines for a new eligible match", async () => {
    useLiveDevOutboxEnv();
    const sqlClient = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(sqlClient, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    await db
      .insert(organizationMarketplaceSettings)
      .values({ organizationId: org!.id, enabled: true })
      .onConflictDoUpdate({
        target: organizationMarketplaceSettings.organizationId,
        set: { enabled: true },
      });

    const members = await db
      .select({ userId: memberships.userId, role: memberships.role })
      .from(memberships)
      .where(eq(memberships.organizationId, org!.id));

    const agentMember =
      members.find((m) => parseRole(m.role) === "agent") ??
      members.find((m) => ["owner", "admin", "manager"].includes(parseRole(m.role)));
    expect(agentMember).toBeTruthy();

    const agentPhone = process.env.VERIFY_CRM_WA_AGENT_PHONE ?? "+38344100998";
    const clientPhone = process.env.VERIFY_CRM_WA_CLIENT_PHONE ?? "+38344100997";

    await saveUserNotificationSettings(agentMember!.userId, {
      whatsappPhone: agentPhone,
      whatsappConsent: true,
      preferences: {
        marketplace_inquiry: false,
        deal_status_change: false,
        task_reminder: false,
      },
    });

    const suffix = Date.now();
    const clientName = `CRM WA Client ${suffix}`;

    const [clientRow] = await db
      .insert(clients)
      .values({
        organizationId: org!.id,
        name: clientName,
        stage: "qualified",
        desiredTransactionType: "rent",
        budgetMin: "350",
        budgetMax: "550",
        budgetCurrency: "EUR",
        preferredLocations: ["Pristina"],
        propertyTypes: ["apartment"],
        bedroomsMin: 2,
        assignedAgentId: agentMember!.userId,
        whatsappPhone: clientPhone,
        whatsappConsentAt: new Date(),
      })
      .returning({ id: clients.id });

    const [propertyRow] = await db
      .insert(properties)
      .values({
        organizationId: org!.id,
        title: `CRM WA Listing ${suffix}`,
        status: "active",
        transactionType: "rent",
        price: "450",
        currency: "EUR",
        city: "Pristina",
        propertyType: "apartment",
        bedrooms: 2,
        marketplaceVisible: false,
        listingAgentId: agentMember!.userId,
        publishedAt: new Date(),
      })
      .returning({ id: properties.id });

    await regenerateMatchesForProperty(org!.id, propertyRow!.id);

    await db
      .update(properties)
      .set({ marketplaceVisible: true })
      .where(eq(properties.id, propertyRow!.id));

    const outboxBefore = await countDevWhatsAppOutboxLines();

    await maybeNotifySavedSearchAlertsOnEligibilityChange(
      org!.id,
      propertyRow!.id,
      {
        status: "active",
        marketplaceVisible: false,
        orgMarketplaceEnabled: true,
        listingModerationStatus: "approved",
        agencyStatus: "active",
      },
      {
        status: "active",
        marketplaceVisible: true,
        orgMarketplaceEnabled: true,
        listingModerationStatus: "approved",
        agencyStatus: "active",
      },
      db,
    );

    const newEntries = await readNewDevWhatsAppOutboxEntries(outboxBefore);

    const clientEntry = newEntries.find(
      (e) => e.text.includes(`Hi ${clientName}`) && e.text.includes(`CRM WA Listing ${suffix}`),
    );
    const agentEntry = newEntries.find(
      (e) =>
        e.text.includes(`CRM WA Listing ${suffix}`) &&
        e.text.includes(clientName) &&
        e.text.includes("Client WhatsApp: sent"),
    );

    expect(clientEntry, `new outbox lines: ${newEntries.length}`).toBeTruthy();
    expect(agentEntry).toBeTruthy();

    console.log(JSON.stringify({ clientEntry, agentEntry, clientId: clientRow!.id, propertyId: propertyRow!.id }, null, 2));

    await sqlClient.end();
    vi.unstubAllEnvs();
  });
});
