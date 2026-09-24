import "server-only";

import { and, eq, inArray, isNull, gte, lte } from "drizzle-orm";

import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import {
  clients,
  deals,
  notaryAppointments,
  organizations,
  properties,
  users,
} from "@/lib/db/schema";
import {
  notifyNotaryAppointmentBroadcast,
  type NotaryNotifyContext,
} from "@/lib/notifications/notary-appointment-notify";
import { ACTIVE_NOTARY_STATUSES } from "@/lib/notary/domain";

export type NotaryReminderRunResult = {
  scanned: number;
  notified: number;
};

function reminderHoursBefore(): number {
  return env().NOTARY_REMINDER_HOURS_BEFORE ?? 24;
}

export async function processNotaryAppointmentReminders(options?: {
  now?: Date;
  graceMinutes?: number;
}): Promise<NotaryReminderRunResult> {
  const now = options?.now ?? new Date();
  const graceMs = (options?.graceMinutes ?? 30) * 60 * 1000;
  const hoursMs = reminderHoursBefore() * 60 * 60 * 1000;
  const target = new Date(now.getTime() + hoursMs);
  const windowStart = new Date(target.getTime() - graceMs);
  const windowEnd = new Date(target.getTime() + graceMs);

  const rows = await getDb()
    .select({
      id: notaryAppointments.id,
      organizationId: notaryAppointments.organizationId,
      dealId: notaryAppointments.dealId,
      notaryName: notaryAppointments.notaryName,
      notaryAddress: notaryAppointments.notaryAddress,
      appointmentAt: notaryAppointments.appointmentAt,
      notes: notaryAppointments.notes,
    })
    .from(notaryAppointments)
    .where(
      and(
        inArray(notaryAppointments.status, [...ACTIVE_NOTARY_STATUSES]),
        isNull(notaryAppointments.reminderSentAt),
        gte(notaryAppointments.appointmentAt, windowStart),
        lte(notaryAppointments.appointmentAt, windowEnd),
      ),
    );

  let notified = 0;

  for (const row of rows) {
    const [org] = await getDb()
      .select({ slug: organizations.slug })
      .from(organizations)
      .where(eq(organizations.id, row.organizationId))
      .limit(1);

    const [dealRow] = await getDb()
      .select({
        propertyTitle: properties.title,
        clientName: clients.name,
        clientEmail: clients.email,
        clientWhatsappPhone: clients.whatsappPhone,
        clientWhatsappConsentAt: clients.whatsappConsentAt,
        assignedAgentId: deals.assignedAgentId,
      })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .innerJoin(properties, eq(properties.id, deals.propertyId))
      .where(and(eq(deals.organizationId, row.organizationId), eq(deals.id, row.dealId)))
      .limit(1);

    if (!dealRow || !org) continue;

    let agentEmail: string | null = null;
    if (dealRow.assignedAgentId) {
      const [agent] = await getDb()
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, dealRow.assignedAgentId))
        .limit(1);
      agentEmail = agent?.email ?? null;
    }

    const ctx: NotaryNotifyContext = {
      organizationId: row.organizationId,
      orgSlug: org.slug,
      dealId: row.dealId,
      dealHref: `/${org.slug}/deals/${row.dealId}`,
      propertyTitle: dealRow.propertyTitle,
      clientName: dealRow.clientName,
      clientEmail: dealRow.clientEmail,
      clientWhatsappPhone: dealRow.clientWhatsappPhone,
      clientWhatsappConsentAt: dealRow.clientWhatsappConsentAt,
      assignedAgentId: dealRow.assignedAgentId,
      agentEmail,
      notaryName: row.notaryName,
      notaryAddress: row.notaryAddress,
      appointmentAt: row.appointmentAt,
      notes: row.notes,
    };

    await notifyNotaryAppointmentBroadcast(ctx, "reminder");

    await getDb()
      .update(notaryAppointments)
      .set({ reminderSentAt: now })
      .where(eq(notaryAppointments.id, row.id));

    notified += 1;
  }

  return { scanned: rows.length, notified };
}
