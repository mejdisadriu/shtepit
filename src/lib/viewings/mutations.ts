import "server-only";

import { and, eq } from "drizzle-orm";
import type { z } from "zod";

import type { OrgContext } from "@/lib/authz/guards";
import { logClientActivity } from "@/lib/crm/activity-log";
import { parseStage, stageOrder, STAGE_LABELS, type Stage } from "@/lib/crm/domain";
import { clients, memberships, properties, users, viewings } from "@/lib/db/schema";
import { withOrgContext, type AppTransaction } from "@/lib/db/tenant";
import {
  notifyViewingBroadcast,
  notifyViewingConfirmedAgentOnly,
  type ViewingNotifyContext,
} from "@/lib/notifications/viewing-appointment-notify";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  canCreateViewing,
  canDeleteViewing,
  canUpdateAnyViewing,
  canUpdateViewing,
} from "@/lib/viewings/authorization";
import { findViewingConflicts } from "@/lib/viewings/conflicts";
import { ViewingConflictConfirmationRequired } from "@/lib/viewings/errors";
import { ensureReviewInvitationForViewing } from "@/lib/reviews/invitations";
import { canTransitionViewingStatus } from "@/lib/reviews/viewing-transitions";
import type { ViewingStatus } from "@/lib/viewings/domain";
import { listActiveViewingIntervals } from "@/lib/viewings/queries";
import type {
  viewingRescheduleSchema,
  viewingScheduleSchema,
} from "@/lib/validation/viewings";

type ScheduleForm = z.infer<typeof viewingScheduleSchema>;
type RescheduleForm = z.infer<typeof viewingRescheduleSchema>;

async function loadNotifyContext(
  organizationId: string,
  orgSlug: string,
  viewingId: string,
): Promise<ViewingNotifyContext | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: viewings.id,
        clientName: clients.name,
        clientEmail: clients.email,
        clientWhatsappPhone: clients.whatsappPhone,
        clientWhatsappConsentAt: clients.whatsappConsentAt,
        propertyTitle: properties.title,
        addressLine1: properties.addressLine1,
        city: properties.city,
        assignedAgentId: viewings.assignedAgentId,
        startsAt: viewings.startsAt,
        durationMinutes: viewings.durationMinutes,
        notes: viewings.notes,
      })
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .where(and(eq(viewings.organizationId, organizationId), eq(viewings.id, viewingId)))
      .limit(1);

    if (!row) return null;

    const [agent] = await tx
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, row.assignedAgentId))
      .limit(1);

    const address = [row.addressLine1, row.city].filter(Boolean).join(", ") || null;

    return {
      organizationId,
      orgSlug,
      viewingId: row.id,
      viewingHref: `/${orgSlug}/calendar?viewing=${row.id}`,
      clientName: row.clientName,
      clientEmail: row.clientEmail,
      clientWhatsappPhone: row.clientWhatsappPhone,
      clientWhatsappConsentAt: row.clientWhatsappConsentAt,
      propertyTitle: row.propertyTitle,
      propertyAddress: address,
      assignedAgentId: row.assignedAgentId,
      agentEmail: agent?.email ?? null,
      startsAt: row.startsAt,
      durationMinutes: row.durationMinutes,
      notes: row.notes,
    };
  });
}

async function assertAgentInOrg(organizationId: string, agentId: string): Promise<void> {
  const [member] = await withOrgContext(organizationId, async (tx) =>
    tx
      .select({ id: memberships.id })
      .from(memberships)
      .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, agentId)))
      .limit(1),
  );
  if (!member) throw new ForbiddenError("Assigned agent must be a member of this organization.");
}

async function assertClientAndProperty(organizationId: string, clientId: string, propertyId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [client] = await tx
      .select({ id: clients.id, stage: clients.stage })
      .from(clients)
      .where(and(eq(clients.organizationId, organizationId), eq(clients.id, clientId)))
      .limit(1);
    if (!client) throw new NotFoundError("Client not found.");

    const [property] = await tx
      .select({ id: properties.id })
      .from(properties)
      .where(and(eq(properties.organizationId, organizationId), eq(properties.id, propertyId)))
      .limit(1);
    if (!property) throw new NotFoundError("Property not found.");

    return client;
  });
}

async function maybeAdvanceClientToViewing(
  tx: AppTransaction,
  organizationId: string,
  clientId: string,
  currentStage: string,
  actorUserId: string,
): Promise<void> {
  const stage = parseStage(currentStage);
  const target: Stage = "viewing";
  if (stageOrder(stage) >= stageOrder(target)) return;

  await tx
    .update(clients)
    .set({ stage: target, stageChangedAt: new Date() })
    .where(eq(clients.id, clientId));

  await logClientActivity(tx, {
    organizationId,
    clientId,
    type: "stage_changed",
    summary: `Stage → ${STAGE_LABELS[target]}`,
    actorUserId,
    metadata: { from: stage, to: target, reason: "viewing_scheduled" },
  });
}

async function enforceConflicts(
  organizationId: string,
  candidate: {
    startsAt: Date;
    durationMinutes: number;
    assignedAgentId: string;
    propertyId: string;
    excludeViewingId?: string;
  },
  confirmDespiteConflicts: boolean,
): Promise<void> {
  const existing = await listActiveViewingIntervals(organizationId, candidate.excludeViewingId);
  const conflicts = findViewingConflicts(candidate, existing);
  if (conflicts.length > 0 && !confirmDespiteConflicts) {
    throw new ViewingConflictConfirmationRequired(conflicts);
  }
}

export async function scheduleViewing(
  context: OrgContext,
  data: ScheduleForm,
): Promise<{ viewingId: string }> {
  if (!canCreateViewing(context.role)) {
    throw new ForbiddenError("Your role cannot schedule viewings.");
  }

  if (data.assignedAgentId !== context.user.id && !canUpdateAnyViewing(context.role)) {
    throw new ForbiddenError("Only managers can assign viewings to another agent.");
  }

  await assertAgentInOrg(context.organization.id, data.assignedAgentId);
  const client = await assertClientAndProperty(
    context.organization.id,
    data.clientId,
    data.propertyId,
  );

  await enforceConflicts(
    context.organization.id,
    {
      startsAt: data.startsAt,
      durationMinutes: data.durationMinutes,
      assignedAgentId: data.assignedAgentId,
      propertyId: data.propertyId,
    },
    data.confirmDespiteConflicts ?? false,
  );

  const viewingId = await withOrgContext(context.organization.id, async (tx) => {
    const [inserted] = await tx
      .insert(viewings)
      .values({
        organizationId: context.organization.id,
        clientId: data.clientId,
        propertyId: data.propertyId,
        assignedAgentId: data.assignedAgentId,
        startsAt: data.startsAt,
        durationMinutes: data.durationMinutes,
        status: "scheduled",
        notes: data.notes,
        createdById: context.user.id,
      })
      .returning({ id: viewings.id });

    const id = inserted!.id;

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: data.clientId,
      type: "viewing",
      summary: "Property viewing scheduled",
      detail: data.startsAt.toISOString(),
      actorUserId: context.user.id,
      metadata: { viewingId: id, propertyId: data.propertyId },
    });

    await maybeAdvanceClientToViewing(
      tx,
      context.organization.id,
      data.clientId,
      client.stage,
      context.user.id,
    );

    return id;
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    viewingId,
  );
  if (notifyCtx) await notifyViewingBroadcast(notifyCtx, "scheduled");

  return { viewingId };
}

async function getViewingAccess(organizationId: string, viewingId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: viewings.id,
        assignedAgentId: viewings.assignedAgentId,
        status: viewings.status,
        clientId: viewings.clientId,
        propertyId: viewings.propertyId,
        startsAt: viewings.startsAt,
        durationMinutes: viewings.durationMinutes,
        notes: viewings.notes,
        completedAt: viewings.completedAt,
      })
      .from(viewings)
      .where(and(eq(viewings.organizationId, organizationId), eq(viewings.id, viewingId)))
      .limit(1);
    return row ?? null;
  });
}

function assertCanEditViewing(context: OrgContext, assignedAgentId: string) {
  if (!canUpdateViewing(context.role, context.user.id, { assignedAgentId })) {
    throw new ForbiddenError("You cannot edit this viewing.");
  }
}

export async function confirmViewing(context: OrgContext, viewingId: string): Promise<void> {
  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");
  assertCanEditViewing(context, row.assignedAgentId);

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(viewings)
      .set({ status: "confirmed", updatedAt: new Date() })
      .where(eq(viewings.id, viewingId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: row.clientId,
      type: "viewing",
      summary: "Property viewing confirmed",
      actorUserId: context.user.id,
      metadata: { viewingId },
    });
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    viewingId,
  );
  if (notifyCtx) await notifyViewingConfirmedAgentOnly(notifyCtx);
}

export async function completeViewing(
  context: OrgContext,
  viewingId: string,
): Promise<{ invitationToken?: string }> {
  return setViewingTerminalStatus(context, viewingId, "completed", "Property viewing completed");
}

export async function markViewingNoShow(context: OrgContext, viewingId: string): Promise<void> {
  await setViewingTerminalStatus(context, viewingId, "no_show", "Client no-show for viewing");
}

async function setViewingTerminalStatus(
  context: OrgContext,
  viewingId: string,
  status: ViewingStatus,
  summary: string,
): Promise<{ invitationToken?: string }> {
  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");
  assertCanEditViewing(context, row.assignedAgentId);

  if (!canTransitionViewingStatus(row.status as ViewingStatus, status)) {
    throw new ForbiddenError("Invalid viewing status transition.");
  }

  const now = new Date();

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(viewings)
      .set({
        status,
        updatedAt: now,
        completedAt: status === "completed" ? now : row.completedAt,
      })
      .where(eq(viewings.id, viewingId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: row.clientId,
      type: "viewing",
      summary,
      actorUserId: context.user.id,
      metadata: { viewingId, status },
    });
  });

  if (status === "completed") {
    const invitation = await ensureReviewInvitationForViewing(context.organization.id, viewingId);
    return { invitationToken: invitation?.token };
  }

  return {};
}

export async function cancelViewing(context: OrgContext, viewingId: string): Promise<void> {
  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");
  assertCanEditViewing(context, row.assignedAgentId);

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(viewings)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(viewings.id, viewingId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: row.clientId,
      type: "viewing",
      summary: "Property viewing cancelled",
      actorUserId: context.user.id,
      metadata: { viewingId },
    });
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    viewingId,
  );
  if (notifyCtx) await notifyViewingBroadcast(notifyCtx, "cancelled");
}

export async function rescheduleViewing(
  context: OrgContext,
  viewingId: string,
  data: RescheduleForm,
): Promise<void> {
  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");
  assertCanEditViewing(context, row.assignedAgentId);

  await enforceConflicts(
    context.organization.id,
    {
      startsAt: data.startsAt,
      durationMinutes: data.durationMinutes,
      assignedAgentId: row.assignedAgentId,
      propertyId: row.propertyId,
      excludeViewingId: viewingId,
    },
    data.confirmDespiteConflicts ?? false,
  );

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(viewings)
      .set({
        startsAt: data.startsAt,
        durationMinutes: data.durationMinutes,
        notes: data.notes ?? row.notes,
        status: "scheduled",
        reminderSentAt: null,
        updatedAt: new Date(),
      })
      .where(eq(viewings.id, viewingId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: row.clientId,
      type: "viewing",
      summary: "Property viewing rescheduled",
      detail: data.startsAt.toISOString(),
      actorUserId: context.user.id,
      metadata: { viewingId },
    });
  });

  const notifyCtx = await loadNotifyContext(
    context.organization.id,
    context.organization.slug,
    viewingId,
  );
  if (notifyCtx) await notifyViewingBroadcast(notifyCtx, "rescheduled");
}

export async function reassignViewingAgent(
  context: OrgContext,
  viewingId: string,
  assignedAgentId: string,
): Promise<void> {
  if (!canUpdateAnyViewing(context.role)) {
    throw new ForbiddenError("Only managers can reassign viewings.");
  }
  await assertAgentInOrg(context.organization.id, assignedAgentId);

  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(viewings)
      .set({ assignedAgentId, updatedAt: new Date() })
      .where(eq(viewings.id, viewingId));
  });
}

export async function deleteViewing(context: OrgContext, viewingId: string): Promise<void> {
  if (!canDeleteViewing(context.role)) {
    throw new ForbiddenError("Your role cannot delete viewings.");
  }

  const row = await getViewingAccess(context.organization.id, viewingId);
  if (!row) throw new NotFoundError("Viewing not found.");

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.delete(viewings).where(eq(viewings.id, viewingId));
  });
}
