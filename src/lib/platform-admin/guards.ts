import "server-only";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { getSession, requireUser, type SessionUser } from "@/lib/auth/session";
import { env } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import { platformStaff, users } from "@/lib/db/schema";
import { ForbiddenError } from "@/lib/errors";

export type PlatformAdminRole = "super_admin" | "moderator" | "finance";

export type PlatformAdminContext = {
  user: SessionUser;
  role: PlatformAdminRole;
};

function adminEmailAllowlist(): Set<string> {
  const raw = env().PLATFORM_ADMIN_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function getPlatformAdminContext(): Promise<PlatformAdminContext | null> {
  const session = await getSession();
  if (!session) return null;

  if (session.user.email) {
    const [userRow] = await getDb()
      .select({ suspendedAt: users.suspendedAt })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);
    if (userRow?.suspendedAt) return null;
  }

  const [staff] = await getDb()
    .select()
    .from(platformStaff)
    .where(eq(platformStaff.userId, session.user.id))
    .limit(1);
  if (staff) {
    return {
      user: session.user,
      role: staff.role as PlatformAdminRole,
    };
  }

  const email = session.user.email?.toLowerCase() ?? "";
  if (email && adminEmailAllowlist().has(email)) {
    return { user: session.user, role: "super_admin" };
  }

  return null;
}

export async function requirePlatformAdmin(next = "/admin"): Promise<PlatformAdminContext> {
  const ctx = await getPlatformAdminContext();
  if (!ctx) {
    const session = await getSession();
    if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
    throw new ForbiddenError("You do not have platform administrator access.");
  }
  return ctx;
}

export async function requirePlatformAdminUser(): Promise<PlatformAdminContext> {
  const user = await requireUser("/admin");
  const ctx = await getPlatformAdminContext();
  if (!ctx || ctx.user.id !== user.id) {
    throw new ForbiddenError("You do not have platform administrator access.");
  }
  return ctx;
}

export function canModerateListings(role: PlatformAdminRole): boolean {
  return role === "super_admin" || role === "moderator";
}

export function canManagePayments(role: PlatformAdminRole): boolean {
  return role === "super_admin" || role === "finance";
}