import "server-only";

import { and, eq } from "drizzle-orm";

import type { OrgContext } from "@/lib/authz/guards";
import { canUpdateDeal } from "@/lib/deals/authorization";
import { parseDealStatus } from "@/lib/deals/domain";
import { logDealActivity } from "@/lib/deals/activity-log";
import {
  canScheduleNotaryOnDeal,
  type NotaryAppointmentStatus,
} from "@/lib/notary/domain";
import {
  notifyNotaryAppointmentBroadcast,
  notifyNotaryAppointmentConfirmedAgentOnly,
  type NotaryNotifyContext,
} from "@/lib/notifications/notary-appointment-notify";
import { clients, deals, notaryAppointments, properties, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError, ConflictError } from "@/lib/errors";
import type { z } from "zod";
import type {
  notaryAppointmentFormSchema,
  notaryRescheduleSchema,
} from "@/lib/validation/notary";

type ScheduleForm = z.infer<typeof notaryAppointmentFormSchema>;
type RescheduleForm = z.infer<typeof notaryRescheduleSchema>;

async function loadNotifyContext(
  organizationId: string,
  orgSlug: string,
  dealId: string,
): Promise<NotaryNotifyContext | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        dealId: deals.id,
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
      .where(and(eq(deals.organizationId, organizationId), eq(deals.id, dealId)))
      .limit(1);

    if (!row) return null;

    let agentEmail: string | null = null;
    if (row.assignedAgentId) {
      const [agent] = await tx
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, row.assignedAgentId))
        .limit(1);
      agentEmail = agent?.email ?? null;
    }

    const [appt] = await tx
      .select()
      .from(notaryAppointments)
      .where(
        and(
          eq(notaryAppointments.organizationId, organizationId),
          eq(notaryAppointments.dealId, dealId),
        ),
      )
      .limit(1);

    if (!appt) return null;

    return {
      organizationId,
      orgSlug,
      dealId,
      dealHref: `/${orgSlug}/deals/${dealId}`,
      propertyTitle: row.propertyTitle,
      clientName: row.clientName,
      clientEmail: row.clientEmail,
      clientWhatsappPhone: row.clientWhatsappPhone,
      clientWhatsappConsentAt: row.clientWhatsappConsentAt,
      assignedAgentId: row.assignedAgentId,
      agentEmail,
      notaryName: appt.notaryName,
      notaryAddress: appt.notaryAddress,
      appointmentAt: appt.appointmentAt,
      notes: appt.notes,
    };
  });
}

async function getDealForNotary(organizationId: string, dealId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [deal] = await tx
      .select({
        id: deals.id,
        status: deals.status,
        assignedAgentId: deals.assignedAgentId,
      })
      .from(deals)
      .where(and(eq(deals.organizationId, organizationId), eq(deals.id, dealId)))
      .limit(1);
    return deal ?? null;
  });
}

export async function scheduleNotaryAppointment(
  context: OrgContext,
  dealId: string,
  data: ScheduleForm,
): Promise<void> {
  const deal = await getDealForNotary(context.organization.id, dealId);
  if (!deal) throw new NotFoundError("Deal not found.");
  if (!canScheduleNotaryOnDeal(deal.status)) {
    throw new ForbiddenError("Notary appointments can only be scheduled when the deal is under contract.");
  }
  if (!canUpdateDeal(context.role, context.user.id, { ...deal, status: parseDealStatus(deal.status) })) {
    throw new ForbiddenError("You cannot schedule a notary appointment for this deal.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    const [existing] = await tx
      .select({ id: notaryAppointments.id, status: notaryAppointments.status })
      .from(notaryAppointments)
      .where(
        and(
          eq(notaryAppointments.organizationId, context.organization.id),
          eq(notaryAppointments.dealId, dealId),
        ),
      )
      .limit(1);

    if (existing) {
      const terminal = existing.status === "cancelled" || existing.status === "completed";
      if (!terminal) {
        throw new ConflictError(
          "This deal already has a notary appointment. Reschedule or cancel it first.",
        );
      }
      await tx
        .update(notaryAppointments)
        .set({
          notaryName: data.notaryName,
          notaryAddress: data.notaryAddress,
          appointmentAt: data.appointmentAt,
          status: "scheduled",
          notes: data.notes,
          reminderSentAt: null,
          createdById: context.user.id,
          updatedAt: new Date(),
        })
        .where(eq(notaryAppointments.id, existing.id));
    } else {
      await tx.insert(notaryAppointments).values({
        organizationId: context.organization.id,
        dealId,
        notaryName: data.notaryName,
        notaryAddress: data.notaryAddress,
        appointmentAt: data.appointmentAt,
        status: "scheduled",
        notes: data.notes,
        createdById: context.user.id,
      });
    }

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "notary_scheduled",
      summary: "Notary appointment scheduled",
      detail: data.notaryName,
      actorUserId: context.user.id,
      metadata: { appointmentAt: data.appointmentAt.toISOString() },
    });
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    dealId,
  );
  if (notifyCtx) {
    await notifyNotaryAppointmentBroadcast(notifyCtx, "scheduled");
  }
}

async function updateStatus(
  context: OrgContext,
  dealId: string,
  toStatus: NotaryAppointmentStatus,
  activityType:
    | "notary_confirmed"
    | "notary_completed"
    | "notary_cancelled"
    | "notary_rescheduled",
  summary: string,
) {
  const deal = await getDealForNotary(context.organization.id, dealId);
  if (!deal) throw new NotFoundError("Deal not found.");
  if (!canUpdateDeal(context.role, context.user.id, { ...deal, status: parseDealStatus(deal.status) })) {
    throw new ForbiddenError("You cannot update this notary appointment.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    const [appt] = await tx
      .select({ id: notaryAppointments.id, status: notaryAppointments.status })
      .from(notaryAppointments)
      .where(
        and(
          eq(notaryAppointments.organizationId, context.organization.id),
          eq(notaryAppointments.dealId, dealId),
        ),
      )
      .limit(1);

    if (!appt) throw new NotFoundError("No notary appointment on this deal.");

    await tx
      .update(notaryAppointments)
      .set({ status: toStatus, updatedAt: new Date() })
      .where(eq(notaryAppointments.id, appt.id));

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: activityType,
      summary,
      actorUserId: context.user.id,
    });
  });
}

export async function confirmNotaryAppointment(context: OrgContext, dealId: string): Promise<void> {
  await updateStatus(context, dealId, "confirmed", "notary_confirmed", "Notary appointment confirmed");
  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    dealId,
  );
  if (notifyCtx) await notifyNotaryAppointmentConfirmedAgentOnly(notifyCtx);
}

export async function completeNotaryAppointment(context: OrgContext, dealId: string): Promise<void> {
  await updateStatus(context, dealId, "completed", "notary_completed", "Notary appointment completed");
}

export async function cancelNotaryAppointment(context: OrgContext, dealId: string): Promise<void> {
  await updateStatus(context, dealId, "cancelled", "notary_cancelled", "Notary appointment cancelled");
  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    dealId,
  );
  if (notifyCtx) await notifyNotaryAppointmentBroadcast(notifyCtx, "cancelled");
}

export async function rescheduleNotaryAppointment(
  context: OrgContext,
  dealId: string,
  data: RescheduleForm,
): Promise<void> {
  const deal = await getDealForNotary(context.organization.id, dealId);
  if (!deal) throw new NotFoundError("Deal not found.");
  if (!canUpdateDeal(context.role, context.user.id, { ...deal, status: parseDealStatus(deal.status) })) {
    throw new ForbiddenError("You cannot reschedule this notary appointment.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    const [appt] = await tx
      .select({ id: notaryAppointments.id })
      .from(notaryAppointments)
      .where(
        and(
          eq(notaryAppointments.organizationId, context.organization.id),
          eq(notaryAppointments.dealId, dealId),
        ),
      )
      .limit(1);

    if (!appt) throw new NotFoundError("No notary appointment on this deal.");

    await tx
      .update(notaryAppointments)
      .set({
        notaryName: data.notaryName,
        notaryAddress: data.notaryAddress,
        appointmentAt: data.appointmentAt,
        notes: data.notes,
        status: "rescheduled",
        reminderSentAt: null,
        updatedAt: new Date(),
      })
      .where(eq(notaryAppointments.id, appt.id));

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "notary_rescheduled",
      summary: "Notary appointment rescheduled",
      detail: data.notaryName,
      actorUserId: context.user.id,
      metadata: { appointmentAt: data.appointmentAt.toISOString() },
    });
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    dealId,
  );
  if (notifyCtx) await notifyNotaryAppointmentBroadcast(notifyCtx, "rescheduled");
}
