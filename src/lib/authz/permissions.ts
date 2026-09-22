/**
 * Permission matrix.
 *
 * Permissions are `resource:action` strings granted explicitly per role.
 * Only resources that exist in Phase 1 appear here; CRM, property, and AI
 * permissions are added by the phase that builds those features.
 *
 * To extend: add the permission to PERMISSIONS, then grant it in ROLE_GRANTS.
 * The exhaustiveness of ROLE_GRANTS is enforced by the type system, so a new
 * role cannot be added without deciding what it may do.
 */
import { ROLES, type Role } from "./roles";

export const PERMISSIONS = [
  "organization:read",
  "organization:update",
  "organization:delete",
  "member:read",
  "member:invite",
  "member:update_role",
  "member:remove",
  "invitation:revoke",
  "audit_log:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_GRANTS: Record<Role, readonly Permission[]> = {
  owner: [
    "organization:read",
    "organization:update",
    "organization:delete",
    "member:read",
    "member:invite",
    "member:update_role",
    "member:remove",
    "invitation:revoke",
    "audit_log:read",
  ],
  admin: [
    "organization:read",
    "organization:update",
    "member:read",
    "member:invite",
    "member:update_role",
    "member:remove",
    "invitation:revoke",
    "audit_log:read",
  ],
  manager: [
    "organization:read",
    "member:read",
    "member:invite",
    "invitation:revoke",
  ],
  agent: ["organization:read", "member:read"],
  assistant: ["organization:read", "member:read"],
  viewer: ["organization:read", "member:read"],
};

const GRANT_SETS = ROLES.reduce(
  (acc, role) => {
    acc[role] = new Set(ROLE_GRANTS[role]);
    return acc;
  },
  {} as Record<Role, ReadonlySet<Permission>>,
);

export function can(role: Role, permission: Permission): boolean {
  return GRANT_SETS[role].has(permission);
}

export function canAll(role: Role, permissions: Permission[]): boolean {
  return permissions.every((permission) => can(role, permission));
}

export function canAny(role: Role, permissions: Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}

export function permissionsFor(role: Role): Permission[] {
  return [...ROLE_GRANTS[role]];
}
