/**
 * CRM authorization helpers.
 *
 * Row-level permissions such as "may this agent edit this client?" are checked
 * here against the membership role and the client row. Callers must still run
 * inside withOrgContext so the database enforces tenant isolation.
 */
import { can, type Permission } from "@/lib/authz/permissions";
import type { Role } from "@/lib/authz/roles";

export type ClientAccessRow = {
  assignedAgentId: string | null;
};

export function canReadClients(role: Role): boolean {
  return can(role, "client:read");
}

export function canCreateClient(role: Role): boolean {
  return can(role, "client:create");
}

export function canAssignClients(role: Role): boolean {
  return can(role, "client:assign");
}

export function canDeleteClient(role: Role): boolean {
  return can(role, "client:delete");
}

export function canUpdateAnyClient(role: Role): boolean {
  return can(role, "client:update");
}

/** Whether this user may change fields on this client row. */
export function canUpdateClient(
  role: Role,
  userId: string,
  client: ClientAccessRow,
): boolean {
  if (can(role, "client:update")) return true;
  if (can(role, "client:update_own") && client.assignedAgentId === userId) {
    return true;
  }
  return false;
}

export function assertClientReadable(role: Role) {
  if (!canReadClients(role)) {
    throw new Error("Role cannot read clients");
  }
}

export function requiredPermissionForClientWrite(
  role: Role,
  userId: string,
  client: ClientAccessRow,
): Permission | null {
  if (canUpdateAnyClient(role)) return "client:update";
  if (canUpdateClient(role, userId, client)) return "client:update_own";
  return null;
}
