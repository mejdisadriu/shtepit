import { can, type Permission } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export type ViewingAccessRow = {
  assignedAgentId: string;
};

export function canReadViewings(role: Role): boolean {
  return can(role, "viewing:read");
}

export function canCreateViewing(role: Role): boolean {
  return can(role, "viewing:create");
}

export function canDeleteViewing(role: Role): boolean {
  return can(role, "viewing:delete");
}

export function canUpdateAnyViewing(role: Role): boolean {
  return can(role, "viewing:update");
}

export function canUpdateViewing(role: Role, userId: string, viewing: ViewingAccessRow): boolean {
  if (can(role, "viewing:update")) return true;
  if (can(role, "viewing:update_own") && viewing.assignedAgentId === userId) return true;
  return false;
}

/** Manager+ may filter calendar by any agent; agents default to self only. */
export function canFilterViewingsByAnyAgent(role: Role): boolean {
  return can(role, "viewing:update");
}

export function assertViewingReadable(role: Role) {
  if (!canReadViewings(role)) {
    throw new Error("Role cannot read viewings");
  }
}

export function requiredPermissionForViewingWrite(
  role: Role,
  userId: string,
  viewing: ViewingAccessRow,
): Permission | null {
  if (canUpdateAnyViewing(role)) return "viewing:update";
  if (canUpdateViewing(role, userId, viewing)) return "viewing:update_own";
  return null;
}
