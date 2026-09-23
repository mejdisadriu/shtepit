import "server-only";

import { and, eq } from "drizzle-orm";

import { env } from "@/lib/config/env";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import {
  marketplaceSavedSearchAlerts,
  marketplaceSavedSearches,
  organizationMarketplaceSettings,
  properties,
} from "@/lib/db/schema";
import { sendMail } from "@/lib/email/mailer";
import {
  formatMatchExplanationHtml,
  formatMatchExplanationPlain,
} from "@/lib/marketplace/format-alert-email";
import {
  isPropertyPubliclyEligible,
  loadPropertyPublicSnapshot,
} from "@/lib/marketplace/public-eligibility";
import { buildUnsubscribeUrl, createSignedUnsubscribeToken, parseSavedSearchCriteria } from "@/lib/marketplace/saved-searches";
import { MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD } from "@/lib/marketplace/saved-search-constants";
import {
  clientProfileFromSavedSearch,
  computeMatch,
  propertyProfileFromRow,
  type MatchExplanation,
} from "@/lib/matching/engine";
import { formatPropertyPrice } from "@/lib/properties/domain";

function appBaseUrl(): string {
  return (env().APP_URL ?? env().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function explanationPayload(
  result: ReturnType<typeof computeMatch>,
): MatchExplanation {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip ids from stored JSON
  const { clientId, propertyId, ...rest } = result;
  return rest;
}

function logSavedSearchAlertDev(
  message: string,
  details: Record<string, unknown>,
): void {
  if (env().NODE_ENV !== "development") return;
  console.info(`[saved-search-alerts] ${message}`, details);
}

export async function notifyMarketplaceSavedSearchesForProperty(
  organizationId: string,
  propertyId: string,
  dbOverride?: Database,
): Promise<number> {
  const db = dbOverride ?? getDb();

  const snapshot = await loadPropertyPublicSnapshot(organizationId, propertyId, db);
  if (!snapshot || !isPropertyPubliclyEligible(snapshot)) {
    logSavedSearchAlertDev("skipped — listing not publicly eligible", {
      organizationId,
      propertyId,
      snapshot,
    });
    return 0;
  }

  const [propertyRow] = await db
    .select({
      id: properties.id,
      title: properties.title,
      status: properties.status,
      transactionType: properties.transactionType,
      price: properties.price,
      currency: properties.currency,
      propertyType: properties.propertyType,
      bedrooms: properties.bedrooms,
      city: properties.city,
      neighborhood: properties.neighborhood,
      addressLine1: properties.addressLine1,
      parking: properties.parking,
      furnished: properties.furnished,
      amenities: properties.amenities,
      sizeSqm: properties.sizeSqm,
      description: properties.description,
    })
    .from(properties)
    .innerJoin(
      organizationMarketplaceSettings,
      eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    )
    .where(
      and(
        eq(properties.organizationId, organizationId),
        eq(properties.id, propertyId),
        eq(organizationMarketplaceSettings.enabled, true),
        eq(properties.status, "active"),
        eq(properties.marketplaceVisible, true),
      ),
    )
    .limit(1);

  if (!propertyRow) {
    logSavedSearchAlertDev("skipped — no active marketplace-visible row (is org marketplace enabled?)", {
      organizationId,
      propertyId,
    });
    return 0;
  }

  const propertyProfile = propertyProfileFromRow(propertyRow);
  const listingUrl = `${appBaseUrl()}/marketplace/${propertyId}`;
  const priceLabel =
    formatPropertyPrice(propertyRow.price, propertyRow.currency) ?? "Price on request";

  const savedRows = await db
    .select()
    .from(marketplaceSavedSearches)
    .where(eq(marketplaceSavedSearches.status, "active"));

  let sent = 0;
  let skippedMatch = 0;

  for (const saved of savedRows) {
    const criteria = parseSavedSearchCriteria(saved.criteria);
    const clientProfile = clientProfileFromSavedSearch(saved.id, criteria);
    const result = computeMatch(clientProfile, propertyProfile);

    if (!result.hardPass || result.score < MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD) {
      skippedMatch += 1;
      logSavedSearchAlertDev("saved search below threshold", {
        organizationId,
        propertyId,
        savedSearchId: saved.id,
        hardPass: result.hardPass,
        score: result.score,
        threshold: MARKETPLACE_SAVED_SEARCH_ALERT_THRESHOLD,
      });
      continue;
    }

    const explanation = explanationPayload(result);

    const inserted = await db
      .insert(marketplaceSavedSearchAlerts)
      .values({
        savedSearchId: saved.id,
        propertyId,
        organizationId,
        score: String(result.score),
        explanation,
      })
      .onConflictDoNothing()
      .returning({ id: marketplaceSavedSearchAlerts.id });

    if (inserted.length === 0) continue;

    const unsubscribeUrl = buildUnsubscribeUrl(createSignedUnsubscribeToken(saved.id));

    const explanationText = formatMatchExplanationPlain(explanation);
    const explanationHtml = formatMatchExplanationHtml(explanation);

    await sendMail({
      to: saved.email,
      subject: `New listing match: ${propertyRow.title}`,
      text: [
        `A new listing may match your saved search (${result.score}% match).`,
        "",
        propertyRow.title,
        priceLabel,
        listingUrl,
        "",
        explanationText,
        "",
        `Unsubscribe from alerts: ${unsubscribeUrl}`,
      ].join("\n"),
      html: [
        `<p>A new listing may match your saved search (<strong>${result.score}%</strong> match).</p>`,
        `<p><strong>${propertyRow.title}</strong><br/>${priceLabel}</p>`,
        `<p><a href="${listingUrl}">View listing</a></p>`,
        explanationHtml,
        `<p style="margin-top:16px;font-size:12px;"><a href="${unsubscribeUrl}">Unsubscribe from alerts</a></p>`,
      ].join(""),
    });

    sent += 1;
  }

  if (sent > 0) {
    logSavedSearchAlertDev("sent alerts", { organizationId, propertyId, sent });
  } else if (savedRows.length > 0) {
    console.log("========== NEXA_ALERT_TRACE notify: eligible listing, no emails sent ==========", {
      organizationId,
      propertyId,
      activeSavedSearches: savedRows.length,
      skippedBelowThreshold: skippedMatch,
    });
  }

  return sent;
}

export async function notifySavedSearchesForNewlyEligibleOrgProperties(
  organizationId: string,
  dbOverride?: Database,
): Promise<void> {
  const db = dbOverride ?? getDb();
  const rows = await db
    .select({ id: properties.id })
    .from(properties)
    .innerJoin(
      organizationMarketplaceSettings,
      eq(organizationMarketplaceSettings.organizationId, properties.organizationId),
    )
    .where(
      and(
        eq(properties.organizationId, organizationId),
        eq(organizationMarketplaceSettings.enabled, true),
        eq(properties.status, "active"),
        eq(properties.marketplaceVisible, true),
      ),
    );

  for (const row of rows) {
    await notifyMarketplaceSavedSearchesForProperty(organizationId, row.id, db);
  }
}
