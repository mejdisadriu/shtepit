import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import {
  canAssignClients,
  canCreateClient,
  canDeleteClient,
  canUpdateClient,
  type ClientAccessRow,
} from "@/lib/crm/authorization";
import { regenerateMatchesForClient } from "@/lib/matching/service";
import { STAGE_LABELS, type Stage } from "@/lib/crm/domain";
import type { OrgContext } from "@/lib/authz/guards";
import { recordAuditEvent } from "@/lib/audit/log";
import { clients } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { z } from "zod";
import type { clientFormSchema } from "@/lib/validation/crm";

type ClientForm = z.infer<typeof clientFormSchema>;

async function getClientAccess(
  organizationId: string,
  clientId: string,
): Promise<(ClientAccessRow & { id: string; stage: Stage; name: string }) | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: clients.id,
        name: clients.name,
        stage: clients.stage,
        assignedAgentId: clients.assignedAgentId,
      })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
    if (!row) return null;
    return { ...row, stage: row.stage as Stage };
  });
}

function assertCanUpdate(context: OrgContext, client: ClientAccessRow) {
  if (!canUpdateClient(context.role, context.user.id, client)) {
    throw new ForbiddenError("You cannot edit this client.");
  }
}

function clientWhatsAppFields(data: ClientForm) {
  const phone = data.whatsappPhone?.trim() || null;
  const consentAt = data.whatsappConsent && phone ? new Date() : null;
  return { whatsappPhone: phone, whatsappConsentAt: consentAt };
}

export async function createClient(
  context: OrgContext,
  data: ClientForm,
): Promise<{ id: string }> {
  if (!canCreateClient(context.role)) {
    throw new ForbiddenError("Your role cannot create clients.");
  }

  if (data.assignedAgentId && !canAssignClients(context.role)) {
    throw new ForbiddenError("Your role cannot assign clients on create.");
  }

  const id = await withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx
      .insert(clients)
      .values({
        organizationId: context.organization.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        preferredLanguage: data.preferredLanguage,
        budgetMin: data.budgetMin,
        budgetMax: data.budgetMax,
        budgetCurrency: data.budgetCurrency,
        preferredLocations: data.preferredLocations,
        propertyTypes: data.propertyTypes,
        bedroomsMin: data.bedroomsMin,
        bedroomsMax: data.bedroomsMax,
        requirements: data.requirements,
        urgency: data.urgency,
        desiredTransactionType: data.desiredTransactionType,
        stage: data.stage,
        source: data.source,
        assignedAgentId: data.assignedAgentId,
        ...clientWhatsAppFields(data),
        createdById: context.user.id,
      })
      .returning({ id: clients.id });

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: row!.id,
      type: "client_created",
      summary: `${data.name} was added`,
      actorUserId: context.user.id,
    });

    if (data.assignedAgentId) {
      await logClientActivity(tx, {
        organizationId: context.organization.id,
        clientId: row!.id,
        type: "assigned",
        summary: "Agent assigned",
        actorUserId: context.user.id,
        metadata: { assignedAgentId: data.assignedAgentId },
      });
    }

    return row!.id;
  });

  await regenerateMatchesForClient(context.organization.id, id);

  return { id };
}

export async function updateClient(
  context: OrgContext,
  clientId: string,
  data: ClientForm,
): Promise<void> {
  const existing = await getClientAccess(context.organization.id, clientId);
  if (!existing) throw new NotFoundError("Client not found.");
  assertCanUpdate(context, existing);

  if (
    data.assignedAgentId !== existing.assignedAgentId &&
    !canAssignClients(context.role)
  ) {
    throw new ForbiddenError("Your role cannot reassign clients.");
  }

  const stageChanging = data.stage !== existing.stage;
  if (stageChanging && !canUpdateClient(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot change this client's stage.");
  }

  const existingFull = await withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx
      .select({
        whatsappConsentAt: clients.whatsappConsentAt,
      })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
    return row;
  });

  const waFields = clientWhatsAppFields(data);
  if (data.whatsappConsent && waFields.whatsappPhone && existingFull?.whatsappConsentAt) {
    waFields.whatsappConsentAt = existingFull.whatsappConsentAt;
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(clients)
      .set({
        name: data.name,
        email: data.email,
        phone: data.phone,
        preferredLanguage: data.preferredLanguage,
        budgetMin: data.budgetMin,
        budgetMax: data.budgetMax,
        budgetCurrency: data.budgetCurrency,
        preferredLocations: data.preferredLocations,
        propertyTypes: data.propertyTypes,
        bedroomsMin: data.bedroomsMin,
        bedroomsMax: data.bedroomsMax,
        requirements: data.requirements,
        urgency: data.urgency,
        desiredTransactionType: data.desiredTransactionType,
        source: data.source,
        assignedAgentId: data.assignedAgentId,
        whatsappPhone: waFields.whatsappPhone,
        whatsappConsentAt: waFields.whatsappConsentAt,
        ...(stageChanging
          ? { stage: data.stage, stageChangedAt: new Date() }
          : {}),
      })
      .where(eq(clients.id, clientId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId,
      type: "details_updated",
      summary: "Details updated",
      actorUserId: context.user.id,
    });

    if (data.assignedAgentId !== existing.assignedAgentId) {
      await logClientActivity(tx, {
        organizationId: context.organization.id,
        clientId,
        type: data.assignedAgentId ? "assigned" : "unassigned",
        summary: data.assignedAgentId ? "Agent assigned" : "Agent unassigned",
        actorUserId: context.user.id,
        metadata: { assignedAgentId: data.assignedAgentId },
      });
    }

    if (stageChanging) {
      await logClientActivity(tx, {
        organizationId: context.organization.id,
        clientId,
        type: "stage_changed",
        summary: `Stage → ${STAGE_LABELS[data.stage]}`,
        actorUserId: context.user.id,
        metadata: { from: existing.stage, to: data.stage },
      });
    }
  });

  await regenerateMatchesForClient(context.organization.id, clientId);
}

export async function changeClientStage(
  context: OrgContext,
  clientId: string,
  stage: Stage,
): Promise<void> {
  const existing = await getClientAccess(context.organization.id, clientId);
  if (!existing) throw new NotFoundError("Client not found.");
  assertCanUpdate(context, existing);

  if (existing.stage === stage) return;

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(clients)
      .set({
        stage,
        stageChangedAt: new Date(),
      })
      .where(eq(clients.id, clientId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId,
      type: "stage_changed",
      summary: `Stage → ${STAGE_LABELS[stage]}`,
      actorUserId: context.user.id,
      metadata: { from: existing.stage, to: stage },
    });
  });

  await regenerateMatchesForClient(context.organization.id, clientId);
}

export async function assignClient(
  context: OrgContext,
  clientId: string,
  assignedAgentId: string | null,
): Promise<void> {
  if (!canAssignClients(context.role)) {
    throw new ForbiddenError("Your role cannot assign clients.");
  }

  const existing = await getClientAccess(context.organization.id, clientId);
  if (!existing) throw new NotFoundError("Client not found.");
  if (existing.assignedAgentId === assignedAgentId) return;

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(clients)
      .set({ assignedAgentId })
      .where(eq(clients.id, clientId));

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId,
      type: assignedAgentId ? "assigned" : "unassigned",
      summary: assignedAgentId ? "Agent assigned" : "Agent unassigned",
      actorUserId: context.user.id,
      metadata: { assignedAgentId },
    });
  });
}

export async function deleteClient(context: OrgContext, clientId: string): Promise<void> {
  if (!canDeleteClient(context.role)) {
    throw new ForbiddenError("Your role cannot delete clients.");
  }

  const existing = await getClientAccess(context.organization.id, clientId);
  if (!existing) throw new NotFoundError("Client not found.");

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.delete(clients).where(eq(clients.id, clientId));
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "client.deleted",
    resourceType: "client",
    resourceId: clientId,
    metadata: { name: existing.name },
  });
}

export async function bulkAssignClients(
  context: OrgContext,
  clientIds: string[],
  assignedAgentId: string | null,
): Promise<number> {
  if (!canAssignClients(context.role)) {
    throw new ForbiddenError("Your role cannot assign clients.");
  }

  let updated = 0;
  for (const id of clientIds) {
    const existing = await getClientAccess(context.organization.id, id);
    if (!existing || existing.assignedAgentId === assignedAgentId) continue;
    await assignClient(context, id, assignedAgentId);
    updated += 1;
  }
  return updated;
}

export async function bulkChangeStage(
  context: OrgContext,
  clientIds: string[],
  stage: Stage,
): Promise<number> {
  let updated = 0;
  for (const id of clientIds) {
    const existing = await getClientAccess(context.organization.id, id);
    if (!existing || existing.stage === stage) continue;
    try {
      await changeClientStage(context, id, stage);
      updated += 1;
    } catch {
      // skip rows the actor cannot edit
    }
  }
  return updated;
}

export async function bulkDeleteClients(
  context: OrgContext,
  clientIds: string[],
): Promise<number> {
  if (!canDeleteClient(context.role)) {
    throw new ForbiddenError("Your role cannot delete clients.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .delete(clients)
      .where(
        and(
          inArray(clients.id, clientIds),
          eq(clients.organizationId, context.organization.id),
        ),
      );
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "client.bulk_deleted",
    resourceType: "client",
    metadata: { count: clientIds.length },
  });

  return clientIds.length;
}