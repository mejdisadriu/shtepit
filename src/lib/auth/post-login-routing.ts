import "server-only";

import { resolveSignedInHomePath } from "@/lib/auth/account-routing";
import { getSession } from "@/lib/auth/session";

const GENERIC_POST_LOGIN = new Set(["/", "/agency", "/continue"]);

/** Safe post-auth redirect: honors `next` when relative, else role-based home. */
export async function resolvePostLoginPath(next?: string | null): Promise<string> {
  const session = await getSession();
  const normalized =
    next && next.startsWith("/") && !next.startsWith("//") ? next : null;

  if (normalized && !GENERIC_POST_LOGIN.has(normalized)) {
    return normalized;
  }

  if (!session) return "/";
  return resolveSignedInHomePath(session.user.id);
}
