import "server-only";

import { createHash } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { appendInboxMessage } from "@/lib/agency/inbox";
import { resolveLeadAssignee } from "@/lib/agency/lead-routing";
import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { clients, marketplaceInquiryAttempts, organizations, users } from "@/lib/db/schema";
import { getDb, type Database } from "@/lib/db/client";
import { runInOrgContext, type AppTransaction } from "@/lib/db/tenant";
import { sendMail } from "@/lib/email/mailer";
import { getPublicListingForInquiry } from "@/lib/marketplace/queries";
import { createNotification } from "@/lib/notifications/service";
import { maybeNotifyAgentWhatsApp } from "@/lib/whatsapp/dispatch";
import type { MarketplaceInquiryInput } from "@/lib/validation/marketplace";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function hashIp(ip: string): string {
  const secret = env().AUTH_SECRET ?? "dev-rate-limit";
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

async function checkRateLimit(
  db: Database,
  ipHash: string,
  propertyId: string,
): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(marketplaceInquiryAttempts)
    .where(
      and(
        eq(marketplaceInquiryAttempts.ipHash, ipHash),
        eq(marketplaceInquiryAttempts.propertyId, propertyId),
        gte(marketplaceInquiryAttempts.createdAt, since),
      ),
    );
  return Number(row?.value ?? 0) < RATE_LIMIT_MAX;
}

async function recordAttempt(db: Database, ipHash: string, propertyId: string): Promise<void> {
  await db.insert(marketplaceInquiryAttempts).values({ ipHash, propertyId });
}

export type MarketplaceInquiryResult =
  | { ok: true; clientId: string }
  | { ok: false; code: "not_found" | "rate_limited" | "spam" };

export async function submitMarketplaceInquiry(
  input: MarketplaceInquiryInput,
  clientIp: string,
  dbOverride?: Database,
): Promise<MarketplaceInquiryResult> {
  const db = dbOverride ?? getDb();

  if (input.website) {
    return { ok: false, code: "spam" };
  }

  const listing = await getPublicListingForInquiry(input.propertyId, dbOverride);
  if (!listing) {
    return { ok: false, code: "not_found" };
  }

  const ipHash = hashIp(clientIp || "unknown");
  if (!(await checkRateLimit(db, ipHash, input.propertyId))) {
    return { ok: false, code: "rate_limited" };
  }

  const requirementsParts = [
    `Marketplace inquiry about: ${listing.title}`,
    input.message?.trim(),
  ].filter(Boolean);

  const inquiryResult = await runInOrgContext(db, listing.organizationId, async (tx) => {
    const orgTx = tx as AppTransaction;
    const [org] = await orgTx
      .select({ slug: organizations.slug })
      .from(organizations)
      .where(eq(organizations.id, listing.organizationId))
      .limit(1);

    const assignedAgentId = await resolveLeadAssignee(orgTx, listing.organizationId, listing.listingAgentId);

    const [row] = await orgTx
      .insert(clients)
      .values({
        organizationId: listing.organizationId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        stage: "new",
        source: "marketplace",
        sourcePropertyId: listing.id,
        requirements: requirementsParts.join("\n\n"),
        urgency: "high",
        assignedAgentId,
      })
      .returning({ id: clients.id });

    await logClientActivity(orgTx, {
      organizationId: listing.organizationId,
      clientId: row!.id,
      type: "marketplace_inquiry",
      summary: "New marketplace inquiry",
      detail: input.message ?? undefined,
      actorUserId: null,
      metadata: { propertyId: listing.id, propertyTitle: listing.title },
    });

    const inboxResult = await appendInboxMessage(orgTx, {
      organizationId: listing.organizationId,
      clientId: row!.id,
      channel: "marketplace",
      direction: "inbound",
      body: [requirementsParts.join("\n\n"), input.message?.trim()].filter(Boolean).join("\n\n"),
      authorUserId: null,
      assignedAgentId,
      subject: listing.title,
    });

    if (assignedAgentId) {
      await createNotification(orgTx, {
        organizationId: listing.organizationId,
        userId: assignedAgentId,
        type: "marketplace_inquiry",
        title: "New marketplace inquiry",
        body: `${input.name} asked about ${listing.title}.`,
        href: org?.slug
          ? `/${org.slug}/conversations/${inboxResult.conversationId}`
          : null,
      });

      const [agent] = await orgTx
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, assignedAgentId))
        .limit(1);

      if (agent?.email) {
        if (integrationStatus("email").configured) {
          await sendMail({
            to: agent.email,
            subject: `Marketplace inquiry: ${listing.title}`,
            text: `${input.name} (${input.email}) inquired about ${listing.title}.\n\n${input.message ?? ""}`,
            html: `<p><strong>${input.name}</strong> (${input.email}) inquired about <strong>${listing.title}</strong>.</p><p>${input.message ?? ""}</p>`,
          });
        } else {
          console.warn(
            `[marketplace] Would email ${agent.email} about inquiry for ${listing.title} (SMTP not configured).`,
          );
        }
      }

      const clientHref =
        org?.slug && row?.id ? `${env().APP_URL}/${org.slug}/clients/${row.id}` : env().APP_URL;

      return {
        clientId: row!.id,
        whatsapp: {
          userId: assignedAgentId,
          text: `Shtëpit: New marketplace inquiry from ${input.name} about "${listing.title}". ${clientHref}`,
        },
      };
    }

    // Private listings (no agency members): notify the listing contact email.
    const contactEmail =
      listing.guestContactEmail?.trim() || listing.publicContactEmail?.trim();
    if (contactEmail) {
      if (integrationStatus("email").configured) {
        await sendMail({
          to: contactEmail,
          subject: `Marketplace inquiry: ${listing.title}`,
          text: `${input.name} (${input.email}${input.phone ? `, ${input.phone}` : ""}) inquired about ${listing.title}.\n\n${input.message ?? ""}`,
          html: `<p><strong>${input.name}</strong> (${input.email}${input.phone ? `, ${input.phone}` : ""}) inquired about <strong>${listing.title}</strong>.</p><p>${input.message ?? ""}</p>`,
        });
      } else {
        console.warn(
          `[marketplace] Would email ${contactEmail} about inquiry for ${listing.title} (SMTP not configured).`,
        );
      }
    }

    return { clientId: row!.id, whatsapp: null as { userId: string; text: string } | null };
  });

  if (inquiryResult.whatsapp) {
    await maybeNotifyAgentWhatsApp({
      userId: inquiryResult.whatsapp.userId,
      event: "marketplace_inquiry",
      text: inquiryResult.whatsapp.text,
      db,
    });
  }

  await recordAttempt(db, ipHash, input.propertyId);
  return { ok: true, clientId: inquiryResult.clientId };
}
