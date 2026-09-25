/**
 * Permission matrix.
 *
 * Permissions are `resource:action` strings granted explicitly per role.
 * CRM permissions follow docs/adr/0006-crm-data-model.md.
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
  "client:read",
  "client:create",
  "client:update",
  "client:update_own",
  "client:assign",
  "client:delete",
  "property:read",
  "property:create",
  "property:update",
  "property:update_own",
  "property:assign",
  "property:delete",
  "deal:read",
  "deal:create",
  "deal:update",
  "deal:update_own",
  "deal:delete",
  "deal:close",
  "viewing:read",
  "viewing:create",
  "viewing:update",
  "viewing:update_own",
  "viewing:delete",
  "performance:read_own",
  "performance:read_team",
  "market_intelligence:read",
  "ai:use",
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
    "client:read",
    "client:create",
    "client:update",
    "client:update_own",
    "client:assign",
    "client:delete",
    "property:read",
    "property:create",
    "property:update",
    "property:update_own",
    "property:assign",
    "property:delete",
    "deal:read",
    "deal:create",
    "deal:update",
    "deal:update_own",
    "deal:delete",
    "deal:close",
    "viewing:read",
    "viewing:create",
    "viewing:update",
    "viewing:update_own",
    "viewing:delete",
    "performance:read_own",
    "performance:read_team",
    "market_intelligence:read",
    "ai:use",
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
    "client:read",
    "client:create",
    "client:update",
    "client:update_own",
    "client:assign",
    "client:delete",
    "property:read",
    "property:create",
    "property:update",
    "property:update_own",
    "property:assign",
    "property:delete",
    "deal:read",
    "deal:create",
    "deal:update",
    "deal:update_own",
    "deal:delete",
    "deal:close",
    "viewing:read",
    "viewing:create",
    "viewing:update",
    "viewing:update_own",
    "viewing:delete",
    "performance:read_own",
    "performance:read_team",
    "market_intelligence:read",
    "ai:use",
  ],
  manager: [
    "organization:read",
    "member:read",
    "member:invite",
    "invitation:revoke",
    "client:read",
    "client:create",
    "client:update",
    "client:update_own",
    "client:assign",
    "property:read",
    "property:create",
    "property:update",
    "property:update_own",
    "property:assign",
    "deal:read",
    "deal:create",
    "deal:update",
    "deal:update_own",
    "deal:close",
    "viewing:read",
    "viewing:create",
    "viewing:update",
    "viewing:update_own",
    "performance:read_own",
    "performance:read_team",
    "market_intelligence:read",
    "ai:use",
  ],
  agent: [
    "organization:read",
    "member:read",
    "client:read",
    "client:create",
    "client:update_own",
    "property:read",
    "property:create",
    "property:update_own",
    "deal:read",
    "deal:create",
    "deal:update_own",
    "viewing:read",
    "viewing:create",
    "viewing:update_own",
    "performance:read_own",
    "market_intelligence:read",
    "ai:use",
  ],
  assistant: [
    "organization:read",
    "member:read",
    "client:read",
    "property:read",
    "deal:read",
    "viewing:read",
  ],
  viewer: [
    "organization:read",
    "member:read",
    "client:read",
    "property:read",
    "deal:read",
    "viewing:read",
  ],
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
