import "server-only";

import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";

import { recordAuditEvent } from "@/lib/audit/log";
import type { OrgContext } from "@/lib/authz/guards";
import { getAuth } from "@/lib/auth/auth";
import { assignableRoles, outranks, parseRole, type Role } from "@/lib/authz/roles";
import { can } from "@/lib/authz/permissions";
import { invitations } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError } from "@/lib/errors";

export type PendingInvitationRow = {
  id: string;
  email: string;
  role: Role;
  expiresAt: Date;
  createdAt: Date;
};

export async function listPendingInvitations(
  organizationId: string,
): Promise<PendingInvitationRow[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .where(eq(invitations.status, "pending"))
      .orderBy(desc(invitations.createdAt));

    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      role: parseRole(row.role),
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    }));
  });
}

function assertCanAssignRole(actor: OrgContext, targetRole: Role) {
  if (!can(actor.role, "member:invite") && !can(actor.role, "member:update_role")) {
    throw new ForbiddenError("Your role cannot manage members.");
  }
  if (!assignableRoles(actor.role).includes(targetRole)) {
    throw new ForbiddenError(`Your role cannot assign the ${targetRole} role.`);
  }
}

export async function inviteOrganizationMember(
  context: OrgContext,
  input: { email: string; role: Role; resend?: boolean },
): Promise<void> {
  assertCanAssignRole(context, input.role);

  await getAuth().api.createInvitation({
    body: {
      email: input.email,
      role: input.role,
      organizationId: context.organization.id,
      resend: input.resend ?? true,
    },
    headers: await headers(),
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "member.invited",
    resourceType: "invitation",
    metadata: { email: input.email, role: input.role },
  });
}

export async function cancelOrganizationInvitation(
  context: OrgContext,
  invitationId: string,
): Promise<void> {
  if (!can(context.role, "invitation:revoke") && !can(context.role, "member:invite")) {
    throw new ForbiddenError("Your role cannot revoke invitations.");
  }

  await getAuth().api.cancelInvitation({
    body: { invitationId },
    headers: await headers(),
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "member.invitation_revoked",
    resourceType: "invitation",
    resourceId: invitationId,
  });
}

export async function updateOrganizationMemberRole(
  context: OrgContext,
  memberId: string,
  role: Role,
  targetCurrentRole: Role,
): Promise<void> {
  if (!can(context.role, "member:update_role")) {
    throw new ForbiddenError("Your role cannot change member roles.");
  }
  if (!outranks(context.role, targetCurrentRole) && context.role !== targetCurrentRole) {
    throw new ForbiddenError("You cannot change the role of someone at or above your level.");
  }
  assertCanAssignRole(context, role);

  await getAuth().api.updateMemberRole({
    body: {
      memberId,
      role,
      organizationId: context.organization.id,
    },
    headers: await headers(),
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "member.role_changed",
    resourceType: "membership",
    resourceId: memberId,
    metadata: { role },
  });
}

export async function removeOrganizationMember(
  context: OrgContext,
  memberId: string,
  targetUserId: string,
  targetRole: Role,
): Promise<void> {
  if (!can(context.role, "member:remove")) {
    throw new ForbiddenError("Your role cannot remove members.");
  }
  if (targetUserId === context.user.id) {
    throw new ForbiddenError("You cannot remove yourself.");
  }
  if (!outranks(context.role, targetRole)) {
    throw new ForbiddenError("You cannot remove someone at or above your level.");
  }

  await getAuth().api.removeMember({
    body: {
      memberIdOrEmail: memberId,
      organizationId: context.organization.id,
    },
    headers: await headers(),
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "member.removed",
    resourceType: "membership",
    resourceId: memberId,
    metadata: { userId: targetUserId, role: targetRole },
  });
}

export async function acceptOrganizationInvitation(invitationId: string): Promise<void> {
  await getAuth().api.acceptInvitation({
    body: { invitationId },
    headers: await headers(),
  });
}
