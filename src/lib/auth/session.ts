import "server-only";

/**
 * Server-side session access.
 *
 * Every authenticated page and action resolves identity here. There is no
 * client-supplied organization or role anywhere in this path — both are read
 * from the database on the server for each request.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { isAuthConfigured } from "@/lib/config/integrations";
import { getAuth } from "./auth";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
};

export type ActiveSession = {
  user: SessionUser;
  activeOrganizationId: string | null;
};

/** Returns the current session, or null when signed out or unconfigured. */
export async function getSession(): Promise<ActiveSession | null> {
  if (!isAuthConfigured()) return null;

  const result = await getAuth().api.getSession({
    headers: await headers(),
  });

  if (!result?.user) return null;

  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      emailVerified: result.user.emailVerified,
      image: result.user.image,
    },
    activeOrganizationId:
      (result.session as { activeOrganizationId?: string | null })
        .activeOrganizationId ?? null,
  };
}

/** Returns the signed-in user, or redirects to sign-in. */
export async function requireUser(
  returnTo?: string,
): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    const target = returnTo
      ? `/sign-in?next=${encodeURIComponent(returnTo)}`
      : "/sign-in";
    redirect(target);
  }
  return session.user;
}
