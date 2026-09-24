import { can } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";
import { requiresClosePermission, type DealStatus } from "@/lib/deals/domain";

export type DealAccessRow = {
  assignedAgentId: string | null;
  status: DealStatus;
};

export function canReadDeals(role: Role): boolean {
  return can(role, "deal:read");
}

export function canCreateDeal(role: Role): boolean {
  return can(role, "deal:create");
}

export function canDeleteDeal(role: Role): boolean {
  return can(role, "deal:delete");
}

export function canUpdateAnyDeal(role: Role): boolean {
  return can(role, "deal:update");
}

export function canCloseDeal(role: Role): boolean {
  return can(role, "deal:close");
}

export function canUpdateDeal(role: Role, userId: string, deal: DealAccessRow): boolean {
  if (canUpdateAnyDeal(role)) return true;
  if (can(role, "deal:update_own") && deal.assignedAgentId === userId) return true;
  return false;
}

export function canTransitionDealStatus(
  role: Role,
  userId: string,
  deal: DealAccessRow,
  toStatus: DealStatus,
): boolean {
  if (requiresClosePermission(toStatus)) {
    return canCloseDeal(role);
  }
  return canUpdateDeal(role, userId, deal);
}
