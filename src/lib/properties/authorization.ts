import { can, type Permission } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export type PropertyAccessRow = {
  listingAgentId: string | null;
  createdById?: string | null;
};

export function canReadProperties(role: Role): boolean {
  return can(role, "property:read");
}

export function canCreateProperty(role: Role): boolean {
  return can(role, "property:create");
}

export function canDeleteProperty(role: Role): boolean {
  return can(role, "property:delete");
}

export function canUpdateAnyProperty(role: Role): boolean {
  return can(role, "property:update");
}

export function canAssignListing(role: Role): boolean {
  return can(role, "property:assign");
}

export function canUpdateProperty(
  role: Role,
  userId: string,
  property: PropertyAccessRow,
): boolean {
  if (can(role, "property:update")) return true;
  if (!can(role, "property:update_own")) return false;
  if (property.listingAgentId === userId) return true;
  if (property.createdById === userId) return true;
  return false;
}

export function requiredPropertyWritePermission(
  role: Role,
  userId: string,
  property: PropertyAccessRow,
): Permission | null {
  if (canUpdateAnyProperty(role)) return "property:update";
  if (canUpdateProperty(role, userId, property)) return "property:update_own";
  return null;
}
