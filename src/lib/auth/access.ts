/**
 * Access control for the authentication layer's organization plugin.
 *
 * This governs what the *plugin's own endpoints* allow — inviting, removing,
 * and re-roling members. It is intentionally separate from
 * lib/authz/permissions.ts, which governs what the application's own features
 * allow and is the authority for everything we build ourselves.
 *
 * Both are driven by the same six roles, so they cannot disagree about who
 * exists; they only differ in what they each protect.
 */
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

import { ROLES, type Role } from "@/lib/authz/roles";

export const accessControl = createAccessControl({ ...defaultStatements });

const owner = accessControl.newRole({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  team: ["create", "update", "delete"],
  ac: ["create", "read", "update", "delete"],
});

const admin = accessControl.newRole({
  organization: ["update"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  team: ["create", "update", "delete"],
  ac: ["read"],
});

// Managers build out their team but cannot touch organization settings.
const manager = accessControl.newRole({
  member: ["create"],
  invitation: ["create", "cancel"],
});

// Roles below manager hold no organization-management rights at all.
const agent = accessControl.newRole({});
const assistant = accessControl.newRole({});
const viewer = accessControl.newRole({});

export const roles = {
  owner,
  admin,
  manager,
  agent,
  assistant,
  viewer,
} satisfies Record<Role, unknown>;

/** Guards against ROLES and this map drifting apart. */
export const ACCESS_CONTROLLED_ROLES = ROLES;
