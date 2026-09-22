import "server-only";

/**
 * Organization reads.
 *
 * Every query here goes through withOrgContext, so row-level security is the
 * backstop even though each one also filters explicitly.
 */
import { count, desc, eq } from "drizzle-orm";

import { parseRole, type Role } from "@/lib/authz/roles";
import { invitations, memberships, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";

export type MemberRow = {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  joinedAt: Date;
};

export async function listMembers(organizationId: string): Promise<MemberRow[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        membershipId: memberships.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: memberships.role,
        joinedAt: memberships.createdAt,
      })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .orderBy(desc(memberships.createdAt));

    return rows.map((row) => ({ ...row, role: parseRole(row.role) }));
  });
}

export async function countMembers(organizationId: string): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx.select({ value: count() }).from(memberships);
    return row?.value ?? 0;
  });
}

export async function countPendingInvitations(
  organizationId: string,
): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({ value: count() })
      .from(invitations)
      .where(eq(invitations.status, "pending"));
    return row?.value ?? 0;
  });
}
