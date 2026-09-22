import "server-only";

/**
 * Server-side authorization guards.
 *
 * Every authenticated page and action starts here. The organization slug in
 * the URL is untrusted input: it is resolved to a membership row on the server
 * for the signed-in user, and a non-member is given a 404 rather than a 403 so
 * that the existence of another agency is never revealed.
 *
 * Resolution deliberately uses the privileged connection, because "which
 * organizations does this user belong to?" is inherently a cross-tenant
 * question. Once an organization is established, all data access goes through
 * withOrgContext().
 */
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { getSession, requireUser, type SessionUser } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/authz/permissions";
import { parseRole, type Role } from "@/lib/authz/roles";
import { getDb } from "@/lib/db/client";
import { memberships, organizations } from "@/lib/db/schema";
import { ForbiddenError } from "@/lib/errors";

export type OrganizationSummary = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
};

export type OrgContext = {
  user: SessionUser;
  organization: OrganizationSummary;
  role: Role;
  membershipId: string;
};

/** Organizations the user belongs to, for the organization switcher. */
export async function listUserOrganizations(
  userId: string,
): Promise<(OrganizationSummary & { role: Role })[]> {
  const rows = await getDb()
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      logo: organizations.logo,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(eq(memberships.userId, userId));

  return rows
    .map((row) => ({ ...row, role: parseRole(row.role) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Resolves an organization the user is a member of, or null. Returns null
 * both when the organization does not exist and when the user is not a
 * member — the caller cannot tell those apart, and neither can an attacker.
 */
export async function getOrgContext(slug: string): Promise<OrgContext | null> {
  const session = await getSession();
  if (!session) return null;

  const [row] = await getDb()
    .select({
      membershipId: memberships.id,
      role: memberships.role,
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      logo: organizations.logo,
    })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(and(eq(memberships.userId, session.user.id), eq(organizations.slug, slug)))
    .limit(1);

  if (!row) return null;

  return {
    user: session.user,
    organization: {
      id: row.id,
      name: row.name,
      slug: row.slug,
      logo: row.logo,
    },
    role: parseRole(row.role),
    membershipId: row.membershipId,
  };
}

/**
 * Resolves an organization the user is a member of, enforcing an optional
 * permission. Redirects to sign-in when signed out, 404s when not a member,
 * and throws ForbiddenError when the role is insufficient.
 */
export async function requireOrg(
  slug: string,
  permission?: Permission,
): Promise<OrgContext> {
  await requireUser(`/${slug}`);

  const context = await getOrgContext(slug);
  if (!context) notFound();

  if (permission && !can(context.role, permission)) {
    throw new ForbiddenError(
      `Your role (${context.role}) cannot perform this action.`,
    );
  }

  return context;
}

/** Throws unless the context's role holds the permission. */
export function assertPermission(context: OrgContext, permission: Permission) {
  if (!can(context.role, permission)) {
    throw new ForbiddenError(
      `Your role (${context.role}) cannot perform this action.`,
    );
  }
}
