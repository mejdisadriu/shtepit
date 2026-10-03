"use server";

import { resolvePostLoginPath } from "@/lib/auth/post-login-routing";

export async function getPostLoginRedirectAction(next?: string): Promise<string> {
  return resolvePostLoginPath(next);
}
