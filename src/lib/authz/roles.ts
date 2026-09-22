/**
 * Organization roles.
 *
 * Roles are ordered by scope of authority. The rank is used for one specific
 * rule — you may not act on a member whose rank is at or above your own — and
 * is deliberately *not* used to derive permissions. Permissions are granted
 * explicitly in permissions.ts so that widening one role never silently
 * widens another.
 */
export const ROLES = [
  "owner",
  "admin",
  "manager",
  "agent",
  "assistant",
  "viewer",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_RANK: Record<Role, number> = {
  owner: 60,
  admin: 50,
  manager: 40,
  agent: 30,
  assistant: 20,
  viewer: 10,
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  manager: "Manager",
  agent: "Agent",
  assistant: "Assistant",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner:
    "Full control, including billing and deleting the organization. There is always at least one.",
  admin:
    "Manages members, roles, and organization settings. Cannot delete the organization.",
  manager: "Leads a team. Manages people and work, but not organization settings.",
  agent: "Day-to-day user. Owns their own work and clients.",
  assistant: "Supports agents. Can act on shared work but not manage people.",
  viewer: "Read-only access. Useful for auditors and observers.",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Parses a role from storage, falling back to the least privileged role. */
export function parseRole(value: unknown): Role {
  return isRole(value) ? value : "viewer";
}

/**
 * Whether `actor` may modify or remove a member holding `target`.
 * Equal ranks are refused, so an admin cannot demote another admin.
 */
export function outranks(actor: Role, target: Role): boolean {
  return ROLE_RANK[actor] > ROLE_RANK[target];
}

/** Roles an actor is allowed to assign — never above their own. */
export function assignableRoles(actor: Role): Role[] {
  return ROLES.filter((role) => ROLE_RANK[role] <= ROLE_RANK[actor]);
}
