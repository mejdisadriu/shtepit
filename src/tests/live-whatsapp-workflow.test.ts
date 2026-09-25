/**
 * Live WhatsApp dev-outbox verification (marketplace inquiry path).
 *
 *   pnpm verify:whatsapp-workflow
 */
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/db/client";
import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import { parseRole } from "@/lib/authz/roles";
import {
  countDevWhatsAppOutboxLines,
  readNewDevWhatsAppOutboxEntries,
} from "@/tests/helpers/live-dev-outbox";
import { useLiveDevOutboxEnv } from "@/tests/helpers/live-test-env";
import {
  memberships,
  organizationMarketplaceSettings,
  organizations,
  properties,
  schema,
  users,
} from "@/lib/db/schema";

const ORG_SLUG = process.env.VERIFY_WA_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live WhatsApp workflow (Phase 9)", () => {
  it("marketplace inquiry writes dev WhatsApp outbox for opted-in listing agent", async () => {
    useLiveDevOutboxEnv();
    const sqlClient = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(sqlClient, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const members = await db
      .select({
        userId: memberships.userId,
        role: memberships.role,
        name: users.name,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.organizationId, org!.id));

    const agentMember =
      members.find((m) => parseRole(m.role) === "agent") ??
      members.find((m) => ["owner", "admin", "manager"].includes(parseRole(m.role)));
    expect(agentMember).toBeTruthy();

    const [listing] = await db
      .select({
        id: properties.id,
        title: properties.title,
        listingAgentId: properties.listingAgentId,
      })
      .from(properties)
      .where(
        and(eq(properties.organizationId, org!.id), eq(properties.marketplaceVisible, true)),
      )
      .limit(1);
    expect(listing).toBeTruthy();

    const listingAgentId = agentMember!.userId;

    await db
      .update(properties)
      .set({
        listingAgentId,
        status: "active",
        publishedAt: new Date(),
      })
      .where(eq(properties.id, listing!.id));

    await db
      .insert(organizationMarketplaceSettings)
      .values({ organizationId: org!.id, enabled: true })
      .onConflictDoUpdate({
        target: organizationMarketplaceSettings.organizationId,
        set: { enabled: true },
      });

    const testPhone = process.env.VERIFY_WA_PHONE ?? "+38344100999";

    await saveUserNotificationSettings(listingAgentId, {
      whatsappPhone: testPhone,
      whatsappConsent: true,
      preferences: {
        marketplace_inquiry: true,
        deal_status_change: false,
        task_reminder: false,
      },
    });

    const uniqueSuffix = Date.now();
    const buyerName = `WA Verify ${uniqueSuffix}`;

    const outboxBefore = await countDevWhatsAppOutboxLines();

    const result = await submitMarketplaceInquiry(
      {
        propertyId: listing!.id,
        name: buyerName,
        email: `wa-verify-${uniqueSuffix}@example.com`,
        phone: null,
        message: "Phase 9 WhatsApp verification inquiry",
        website: "",
      },
      `203.0.113.${uniqueSuffix % 200}`,
      db,
    );

    if (!result.ok) {
      console.log("inquiry result", result);
    }
    expect(result.ok, result.ok ? "" : JSON.stringify(result)).toBe(true);

    const newEntries = await readNewDevWhatsAppOutboxEntries(outboxBefore);
    const entry = newEntries.find(
      (e) =>
        e.to.replace(/\s+/g, "") === testPhone.replace(/\s+/g, "") &&
        e.text.includes(buyerName),
    );
    expect(entry, `new outbox lines: ${newEntries.length}`).toBeTruthy();
    expect(entry!.text).toContain(listing!.title);

    console.log(JSON.stringify({ outboxEntry: entry }, null, 2));

    await sqlClient.end();
    vi.unstubAllEnvs();
  });
});
