import "server-only";

import { and, eq, gte } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  clients,
  crmClientMatchAlerts,
  organizations,
  properties,
  propertyClientMatches,
} from "@/lib/db/schema";
import { runInOrgContext } from "@/lib/db/tenant";
import { CRM_CLIENT_MATCH_ALERT_THRESHOLD } from "@/lib/matching/match-alert-constants";
import {
  isPropertyPubliclyEligible,
  loadPropertyPublicSnapshot,
} from "@/lib/marketplace/public-eligibility";
import { createNotification } from "@/lib/notifications/service";
import { formatPropertyPrice } from "@/lib/properties/domain";
import { sendAgentWhatsAppIfConsented, sendClientWhatsAppIfConsented } from "@/lib/whatsapp/dispatch";

function appBaseUrl(): string {
  return (env().APP_URL ?? env().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export async function notifyCrmClientMatchAlertsForProperty(
  organizationId: string,
  propertyId: string,
  dbOverride?: Database,
): Promise<number> {
  const db = dbOverride ?? getDb();

  const snapshot = await loadPropertyPublicSnapshot(organizationId, propertyId, db);
  if (!snapshot || !isPropertyPubliclyEligible(snapshot)) {
    return 0;
  }

  const [orgRow] = await db
    .select({ slug: organizations.slug })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);
  const orgSlug = orgRow?.slug ?? organizationId;

  const [propertyRow] = await db
    .select({
      id: properties.id,
      title: properties.title,
      price: properties.price,
      currency: properties.currency,
    })
    .from(properties)
    .where(and(eq(properties.organizationId, organizationId), eq(properties.id, propertyId)))
    .limit(1);

  if (!propertyRow) return 0;

  const listingUrl = `${appBaseUrl()}/marketplace/${propertyId}`;
  const priceLabel =
    formatPropertyPrice(propertyRow.price, propertyRow.currency) ?? "Price on request";

  const rows = await db
    .select({
      score: propertyClientMatches.score,
      clientId: clients.id,
      clientName: clients.name,
      assignedAgentId: clients.assignedAgentId,
      whatsappPhone: clients.whatsappPhone,
      whatsappConsentAt: clients.whatsappConsentAt,
    })
    .from(propertyClientMatches)
    .innerJoin(
      clients,
      and(
        eq(clients.id, propertyClientMatches.clientId),
        eq(clients.organizationId, propertyClientMatches.organizationId),
      ),
    )
    .where(
      and(
        eq(propertyClientMatches.organizationId, organizationId),
        eq(propertyClientMatches.propertyId, propertyId),
        eq(propertyClientMatches.hardPass, true),
        gte(propertyClientMatches.score, String(CRM_CLIENT_MATCH_ALERT_THRESHOLD)),
      ),
    );

  let sent = 0;

  for (const row of rows) {
    const scoreNum = Number(row.score);

    const inserted = await db
      .insert(crmClientMatchAlerts)
      .values({
        organizationId,
        clientId: row.clientId,
        propertyId,
        score: row.score,
        clientNotified: false,
        agentNotified: false,
      })
      .onConflictDoNothing()
      .returning({ id: crmClientMatchAlerts.id });

    if (inserted.length === 0) continue;

    const clientWa = await sendClientWhatsAppIfConsented(
      {
        whatsappPhone: row.whatsappPhone,
        whatsappConsentAt: row.whatsappConsentAt,
      },
      `Shtëpit: Hi ${row.clientName}, a new listing "${propertyRow.title}" (${priceLabel}) may match what you're looking for (${scoreNum}% match). ${listingUrl}`,
    );

    const clientLink = `${appBaseUrl()}/${orgSlug}/clients/${row.clientId}`;
    const agentSummary = `${propertyRow.title} matches ${row.clientName} (${scoreNum}%). Client WhatsApp: ${
      clientWa.sent ? "sent" : "not sent (no consent or number)"
    }.`;

    let agentWaSent = false;
    const agentId = row.assignedAgentId;

    if (agentId) {
      await runInOrgContext(db, organizationId, async (tx) => {
        await createNotification(tx, {
          organizationId,
          userId: agentId,
          type: "crm_client_match",
          title: "CRM client match",
          body: agentSummary,
          href: `/${orgSlug}/clients/${row.clientId}`,
        });
      });

      const agentWa = await sendAgentWhatsAppIfConsented({
        userId: agentId,
        text: `Shtëpit: ${agentSummary} ${clientLink}`,
        db,
      });
      agentWaSent = agentWa.sent;
    }

    await db
      .update(crmClientMatchAlerts)
      .set({
        clientNotified: clientWa.sent,
        agentNotified: agentWaSent,
      })
      .where(
        and(
          eq(crmClientMatchAlerts.organizationId, organizationId),
          eq(crmClientMatchAlerts.clientId, row.clientId),
          eq(crmClientMatchAlerts.propertyId, propertyId),
        ),
      );

    sent += 1;
  }

  return sent;
}
