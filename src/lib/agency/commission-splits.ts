import "server-only";

import { and, eq } from "drizzle-orm";

import { dealCommissionSplits, users } from "@/lib/db/schema";
import type { OrgContext } from "@/lib/authz/guards";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError } from "@/lib/errors";
import { can } from "@/lib/authz/permissions";

export type CommissionSplitView = {
  id: string;
  userId: string;
  userName: string | null;
  roleLabel: string;
  splitPercent: string;
  splitAmount: string | null;
  payoutStatus: "pending" | "approved" | "paid";
};

export async function listCommissionSplitsForDeal(
  organizationId: string,
  dealId: string,
): Promise<CommissionSplitView[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: dealCommissionSplits.id,
        userId: dealCommissionSplits.userId,
        userName: users.name,
        roleLabel: dealCommissionSplits.roleLabel,
        splitPercent: dealCommissionSplits.splitPercent,
        splitAmount: dealCommissionSplits.splitAmount,
        payoutStatus: dealCommissionSplits.payoutStatus,
      })
      .from(dealCommissionSplits)
      .leftJoin(users, eq(users.id, dealCommissionSplits.userId))
      .where(
        and(
          eq(dealCommissionSplits.organizationId, organizationId),
          eq(dealCommissionSplits.dealId, dealId),
        ),
      );

    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      roleLabel: r.roleLabel,
      splitPercent: String(r.splitPercent),
      splitAmount: r.splitAmount != null ? String(r.splitAmount) : null,
      payoutStatus: r.payoutStatus as CommissionSplitView["payoutStatus"],
    }));
  });
}

export async function replaceCommissionSplits(
  context: OrgContext,
  dealId: string,
  rows: {
    userId: string;
    roleLabel: string;
    splitPercent: number;
    splitAmount?: number | null;
  }[],
): Promise<void> {
  if (!can(context.role, "deal:update") && !can(context.role, "deal:update_own")) {
    throw new ForbiddenError("You cannot edit commission splits.");
  }

  const total = rows.reduce((sum, r) => sum + r.splitPercent, 0);
  if (rows.length > 0 && Math.abs(total - 100) > 0.001) {
    throw new Error("Split percentages must sum to 100%.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .delete(dealCommissionSplits)
      .where(
        and(
          eq(dealCommissionSplits.organizationId, context.organization.id),
          eq(dealCommissionSplits.dealId, dealId),
        ),
      );

    if (rows.length === 0) return;

    await tx.insert(dealCommissionSplits).values(
      rows.map((r) => ({
        organizationId: context.organization.id,
        dealId,
        userId: r.userId,
        roleLabel: r.roleLabel.trim() || "agent",
        splitPercent: String(r.splitPercent),
        splitAmount: r.splitAmount != null ? String(r.splitAmount) : null,
      })),
    );
  });
}

export async function updateSplitPayoutStatus(
  context: OrgContext,
  splitId: string,
  payoutStatus: "pending" | "approved" | "paid",
): Promise<void> {
  if (!can(context.role, "deal:update")) {
    throw new ForbiddenError("Only managers can change payout status.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(dealCommissionSplits)
      .set({ payoutStatus })
      .where(
        and(
          eq(dealCommissionSplits.organizationId, context.organization.id),
          eq(dealCommissionSplits.id, splitId),
        ),
      );
  });
}
