import "server-only";

import { and, eq, ne } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { STAGE_LABELS, type Stage } from "@/lib/crm/domain";
import { logDealActivity } from "@/lib/deals/activity-log";
import {
  canCreateDeal,
  canDeleteDeal,
  canTransitionDealStatus,
  canUpdateDeal,
  type DealAccessRow,
} from "@/lib/deals/authorization";
import {
  computeCommissionAmount,
  DEAL_STATUS_LABELS,
  propertyStatusForClosedDeal,
  type DealStatus,
} from "@/lib/deals/domain";
import type { OrgContext } from "@/lib/authz/guards";
import { recordAuditEvent } from "@/lib/audit/log";
import { clients, deals, properties } from "@/lib/db/schema";
import { withOrgContext, type AppTransaction } from "@/lib/db/tenant";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications/service";
import { env } from "@/lib/config/env";
import { maybeNotifyAgentWhatsApp } from "@/lib/whatsapp/dispatch";
import { logPropertyActivity } from "@/lib/properties/activity-log";
import {
  PROPERTY_STATUS_LABELS,
  type TransactionType,
} from "@/lib/properties/domain";
import type { DealForm, DealStatusTransition } from "@/lib/validation/deals";

async function getDealAccess(
  organizationId: string,
  dealId: string,
): Promise<
  | (DealAccessRow & {
      id: string;
      clientId: string;
      propertyId: string;
      status: DealStatus;
      transactionType: TransactionType;
      clientStage: Stage;
    })
  | null
> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: deals.id,
        clientId: deals.clientId,
        propertyId: deals.propertyId,
        status: deals.status,
        transactionType: deals.transactionType,
        assignedAgentId: deals.assignedAgentId,
        clientStage: clients.stage,
      })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .where(and(eq(deals.organizationId, organizationId), eq(deals.id, dealId)))
      .limit(1);
    if (!row) return null;
    return {
      ...row,
      status: row.status as DealStatus,
      transactionType: row.transactionType as TransactionType,
      clientStage: row.clientStage as Stage,
    };
  });
}

function commissionFields(data: {
  agreedPrice: string | null;
  commissionType: DealForm["commissionType"];
  commissionValue: string | null;
}) {
  const commissionAmount = computeCommissionAmount(
    data.agreedPrice,
    data.commissionType,
    data.commissionValue,
  );
  return { commissionAmount };
}

export async function createDeal(
  context: OrgContext,
  data: DealForm,
): Promise<{ id: string }> {
  if (!canCreateDeal(context.role)) {
    throw new ForbiddenError("Your role cannot create deals.");
  }

  const { commissionAmount } = commissionFields(data);

  const id = await withOrgContext(context.organization.id, async (tx) => {
    const [property] = await tx
      .select({ transactionType: properties.transactionType, title: properties.title })
      .from(properties)
      .where(
        and(eq(properties.organizationId, context.organization.id), eq(properties.id, data.propertyId)),
      )
      .limit(1);
    if (!property) throw new NotFoundError("Property not found.");

    const [client] = await tx
      .select({ name: clients.name })
      .from(clients)
      .where(
        and(eq(clients.organizationId, context.organization.id), eq(clients.id, data.clientId)),
      )
      .limit(1);
    if (!client) throw new NotFoundError("Client not found.");

    const [row] = await tx
      .insert(deals)
      .values({
        organizationId: context.organization.id,
        clientId: data.clientId,
        propertyId: data.propertyId,
        status: "draft",
        transactionType: data.transactionType ?? property.transactionType,
        agreedPrice: data.agreedPrice,
        currency: data.currency,
        commissionType: data.commissionType,
        commissionValue: data.commissionValue,
        commissionAmount,
        expectedCloseDate: data.expectedCloseDate,
        assignedAgentId: data.assignedAgentId ?? context.user.id,
        coAgentId: data.coAgentId,
        referralAgentId: data.referralAgentId,
        notes: data.notes,
        createdById: context.user.id,
      })
      .returning({ id: deals.id });

    const dealId = row!.id;
    const summary = `Deal opened for ${client.name} · ${property.title}`;

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "deal_created",
      summary,
      actorUserId: context.user.id,
    });

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: data.clientId,
      type: "deal_created",
      summary,
      actorUserId: context.user.id,
      metadata: { dealId, propertyId: data.propertyId },
    });

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId: data.propertyId,
      type: "deal_created",
      summary,
      actorUserId: context.user.id,
      metadata: { dealId, clientId: data.clientId },
    });

    return dealId;
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "deal.created",
    resourceType: "deal",
    resourceId: id,
  });

  return { id };
}

export async function updateDeal(
  context: OrgContext,
  dealId: string,
  data: Partial<DealForm>,
): Promise<void> {
  const existing = await getDealAccess(context.organization.id, dealId);
  if (!existing) throw new NotFoundError("Deal not found.");
  if (!canUpdateDeal(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot edit this deal.");
  }
  if (existing.status === "closed" || existing.status === "cancelled") {
    throw new ForbiddenError("Closed or cancelled deals cannot be edited.");
  }

  const agreedPrice =
    data.agreedPrice !== undefined ? data.agreedPrice : undefined;
  const commissionType = data.commissionType;
  const commissionValue =
    data.commissionValue !== undefined ? data.commissionValue : undefined;

  await withOrgContext(context.organization.id, async (tx) => {
    const [current] = await tx
      .select({
        agreedPrice: deals.agreedPrice,
        commissionType: deals.commissionType,
        commissionValue: deals.commissionValue,
      })
      .from(deals)
      .where(eq(deals.id, dealId))
      .limit(1);

    const nextAgreed = agreedPrice !== undefined ? agreedPrice : current?.agreedPrice ?? null;
    const nextType = commissionType ?? (current?.commissionType as DealForm["commissionType"]);
    const nextValue =
      commissionValue !== undefined ? commissionValue : current?.commissionValue ?? null;
    const { commissionAmount } = commissionFields({
      agreedPrice: nextAgreed,
      commissionType: nextType,
      commissionValue: nextValue,
    });

    await tx
      .update(deals)
      .set({
        ...(data.transactionType ? { transactionType: data.transactionType } : {}),
        ...(agreedPrice !== undefined ? { agreedPrice } : {}),
        ...(data.currency ? { currency: data.currency } : {}),
        ...(commissionType ? { commissionType } : {}),
        ...(commissionValue !== undefined ? { commissionValue } : {}),
        commissionAmount,
        ...(data.expectedCloseDate !== undefined
          ? { expectedCloseDate: data.expectedCloseDate }
          : {}),
        ...(data.assignedAgentId !== undefined
          ? { assignedAgentId: data.assignedAgentId }
          : {}),
        ...(data.coAgentId !== undefined ? { coAgentId: data.coAgentId } : {}),
        ...(data.referralAgentId !== undefined
          ? { referralAgentId: data.referralAgentId }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      })
      .where(eq(deals.id, dealId));

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "details_updated",
      summary: "Deal details updated",
      actorUserId: context.user.id,
    });
  });
}

async function assertNoOtherClosedDeal(
  tx: AppTransaction,
  organizationId: string,
  propertyId: string,
  dealId: string,
) {
  const [other] = await tx
    .select({ id: deals.id })
    .from(deals)
    .where(
      and(
        eq(deals.organizationId, organizationId),
        eq(deals.propertyId, propertyId),
        eq(deals.status, "closed"),
        ne(deals.id, dealId),
      ),
    )
    .limit(1);
  if (other) {
    throw new ConflictError(
      "This property already has a closed deal. Only one closed deal per property is allowed.",
    );
  }
}

export async function transitionDealStatus(
  context: OrgContext,
  dealId: string,
  input: DealStatusTransition,
): Promise<void> {
  const existing = await getDealAccess(context.organization.id, dealId);
  if (!existing) throw new NotFoundError("Deal not found.");

  const toStatus = input.status;
  if (existing.status === toStatus) return;

  if (!canTransitionDealStatus(context.role, context.user.id, existing, toStatus)) {
    if (toStatus === "closed" || toStatus === "cancelled") {
      throw new ForbiddenError("Only managers and above can close or cancel deals.");
    }
    throw new ForbiddenError("You cannot change this deal's status.");
  }

  if (toStatus === "cancelled") {
    const reason = input.cancellationReason?.trim();
    if (!reason) {
      throw new ForbiddenError("Cancellation reason is required.");
    }
  }

  if (existing.status === "closed" || existing.status === "cancelled") {
    throw new ForbiddenError("This deal is already finished.");
  }

  let notifyPropertyTitle = "Property";

  await withOrgContext(context.organization.id, async (tx) => {
    if (toStatus === "closed") {
      await assertNoOtherClosedDeal(tx, context.organization.id, existing.propertyId, dealId);
    }

    const closeDate = toStatus === "closed" ? new Date().toISOString().slice(0, 10) : null;

    await tx
      .update(deals)
      .set({
        status: toStatus,
        ...(toStatus === "cancelled"
          ? { cancellationReason: input.cancellationReason!.trim() }
          : {}),
        ...(closeDate ? { actualCloseDate: closeDate } : {}),
      })
      .where(eq(deals.id, dealId));

    await logDealActivity(tx, {
      organizationId: context.organization.id,
      dealId,
      type: "status_changed",
      summary: `Status → ${DEAL_STATUS_LABELS[toStatus]}`,
      actorUserId: context.user.id,
      metadata: { from: existing.status, to: toStatus },
    });

    const clientSummary =
      toStatus === "closed"
        ? "Deal closed"
        : toStatus === "cancelled"
          ? "Deal cancelled"
          : `Deal status → ${DEAL_STATUS_LABELS[toStatus]}`;

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId: existing.clientId,
      type:
        toStatus === "closed"
          ? "deal_closed"
          : toStatus === "cancelled"
            ? "deal_cancelled"
            : "deal_status_changed",
      summary: clientSummary,
      actorUserId: context.user.id,
      metadata: { dealId, to: toStatus },
    });

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId: existing.propertyId,
      type:
        toStatus === "closed"
          ? "deal_closed"
          : toStatus === "cancelled"
            ? "deal_cancelled"
            : "deal_status_changed",
      summary: clientSummary,
      actorUserId: context.user.id,
      metadata: { dealId, to: toStatus },
    });

    if (toStatus === "closed") {
      const nextPropertyStatus = propertyStatusForClosedDeal(existing.transactionType);
      const [prop] = await tx
        .select({ status: properties.status })
        .from(properties)
        .where(eq(properties.id, existing.propertyId))
        .limit(1);

      await tx
        .update(properties)
        .set({ status: nextPropertyStatus })
        .where(eq(properties.id, existing.propertyId));

      if (prop && prop.status !== nextPropertyStatus) {
        await logPropertyActivity(tx, {
          organizationId: context.organization.id,
          propertyId: existing.propertyId,
          type: "status_changed",
          summary: `Status → ${PROPERTY_STATUS_LABELS[nextPropertyStatus]}`,
          actorUserId: context.user.id,
          metadata: { from: prop.status, to: nextPropertyStatus, dealId },
        });
      }

      if (existing.clientStage !== "won") {
        await tx
          .update(clients)
          .set({ stage: "won", stageChangedAt: new Date() })
          .where(eq(clients.id, existing.clientId));

        await logClientActivity(tx, {
          organizationId: context.organization.id,
          clientId: existing.clientId,
          type: "stage_changed",
          summary: `Stage → ${STAGE_LABELS.won}`,
          actorUserId: context.user.id,
          metadata: { from: existing.clientStage, to: "won", dealId },
        });
      }
    }

    if (existing.assignedAgentId) {
      const [propRow] = await tx
        .select({ title: properties.title })
        .from(properties)
        .where(eq(properties.id, existing.propertyId))
        .limit(1);
      notifyPropertyTitle = propRow?.title ?? notifyPropertyTitle;

      const notificationType =
        toStatus === "closed"
          ? "deal_closed"
          : toStatus === "cancelled"
            ? "deal_cancelled"
            : "deal_status_changed";
      const notificationTitle =
        toStatus === "closed"
          ? "Deal closed"
          : toStatus === "cancelled"
            ? "Deal cancelled"
            : "Deal status updated";

      await createNotification(tx, {
        organizationId: context.organization.id,
        userId: existing.assignedAgentId,
        type: notificationType,
        title: notificationTitle,
        body: `${notifyPropertyTitle} → ${DEAL_STATUS_LABELS[toStatus]}`,
        href: `/${context.organization.slug}/deals/${dealId}`,
      });
    }
  });

  if (existing.assignedAgentId) {
    const dealHref = `${env().APP_URL}/${context.organization.slug}/deals/${dealId}`;
    try {
      await maybeNotifyAgentWhatsApp({
        userId: existing.assignedAgentId,
        event: "deal_status_change",
        text: `Shtëpit: Deal "${notifyPropertyTitle}" is now ${DEAL_STATUS_LABELS[toStatus]}. ${dealHref}`,
      });
    } catch (error) {
      console.warn("[deals] WhatsApp notification skipped:", error);
    }
  }

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: toStatus === "closed" ? "deal.closed" : "deal.updated",
    resourceType: "deal",
    resourceId: dealId,
    metadata: { status: toStatus },
  });
}

export async function deleteDeal(context: OrgContext, dealId: string): Promise<void> {
  if (!canDeleteDeal(context.role)) {
    throw new ForbiddenError("Your role cannot delete deals.");
  }
  const existing = await getDealAccess(context.organization.id, dealId);
  if (!existing) throw new NotFoundError("Deal not found.");

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.delete(deals).where(eq(deals.id, dealId));
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "deal.deleted",
    resourceType: "deal",
    resourceId: dealId,
  });
}
