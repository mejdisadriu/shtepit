import "server-only";

import { and, eq, inArray, isNull, gte, lte } from "drizzle-orm";

import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import {
  clients,
  organizations,
  properties,
  users,
  viewings,
} from "@/lib/db/schema";
import {
  notifyViewingBroadcast,
  type ViewingNotifyContext,
} from "@/lib/notifications/viewing-appointment-notify";
import { ACTIVE_VIEWING_STATUSES } from "@/lib/viewings/domain";

export type ViewingReminderRunResult = {
  scanned: number;
  notified: number;
};

function reminderHoursBefore(): number {
  return env().VIEWING_REMINDER_HOURS_BEFORE ?? 2;
}

export async function processViewingReminders(options?: {
  now?: Date;
  graceMinutes?: number;
}): Promise<ViewingReminderRunResult> {
  const now = options?.now ?? new Date();
  const graceMs = (options?.graceMinutes ?? 30) * 60 * 1000;
  const hoursMs = reminderHoursBefore() * 60 * 60 * 1000;
  const target = new Date(now.getTime() + hoursMs);
  const windowStart = new Date(target.getTime() - graceMs);
  const windowEnd = new Date(target.getTime() + graceMs);

  const rows = await getDb()
    .select({
      id: viewings.id,
      organizationId: viewings.organizationId,
      clientId: viewings.clientId,
      propertyId: viewings.propertyId,
      assignedAgentId: viewings.assignedAgentId,
      startsAt: viewings.startsAt,
      durationMinutes: viewings.durationMinutes,
      notes: viewings.notes,
    })
    .from(viewings)
    .where(
      and(
        inArray(viewings.status, [...ACTIVE_VIEWING_STATUSES]),
        isNull(viewings.reminderSentAt),
        gte(viewings.startsAt, windowStart),
        lte(viewings.startsAt, windowEnd),
      ),
    );

  let notified = 0;

  for (const row of rows) {
    const [org] = await getDb()
      .select({ slug: organizations.slug })
      .from(organizations)
      .where(eq(organizations.id, row.organizationId))
      .limit(1);

    const [clientRow] = await getDb()
      .select({
        name: clients.name,
        email: clients.email,
        whatsappPhone: clients.whatsappPhone,
        whatsappConsentAt: clients.whatsappConsentAt,
      })
      .from(clients)
      .where(and(eq(clients.organizationId, row.organizationId), eq(clients.id, row.clientId)))
      .limit(1);

    const [propertyRow] = await getDb()
      .select({
        title: properties.title,
        addressLine1: properties.addressLine1,
        city: properties.city,
      })
      .from(properties)
      .where(
        and(eq(properties.organizationId, row.organizationId), eq(properties.id, row.propertyId)),
      )
      .limit(1);

    if (!clientRow || !propertyRow || !org) continue;

    let agentEmail: string | null = null;
    const [agent] = await getDb()
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, row.assignedAgentId))
      .limit(1);
    agentEmail = agent?.email ?? null;

    const address = [propertyRow.addressLine1, propertyRow.city].filter(Boolean).join(", ") || null;

    const ctx: ViewingNotifyContext = {
      organizationId: row.organizationId,
      orgSlug: org.slug,
      viewingId: row.id,
      viewingHref: `/${org.slug}/calendar?viewing=${row.id}`,
      clientName: clientRow.name,
      clientEmail: clientRow.email,
      clientWhatsappPhone: clientRow.whatsappPhone,
      clientWhatsappConsentAt: clientRow.whatsappConsentAt,
      propertyTitle: propertyRow.title,
      propertyAddress: address,
      assignedAgentId: row.assignedAgentId,
      agentEmail,
      startsAt: row.startsAt,
      durationMinutes: row.durationMinutes,
      notes: row.notes,
    };

    await notifyViewingBroadcast(ctx, "reminder");

    await getDb()
      .update(viewings)
      .set({ reminderSentAt: now })
      .where(eq(viewings.id, row.id));

    notified += 1;
  }

  return { scanned: rows.length, notified };
}
