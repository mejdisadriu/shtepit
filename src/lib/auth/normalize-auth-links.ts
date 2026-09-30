import "server-only";

import { resolvePublicAppUrl } from "@/lib/config/env";

function publicOrigin(): string {
  return resolvePublicAppUrl().replace(/\/$/, "");
}

/** Better Auth may emit /api/auth/* links; emails use clean app routes. */
export function normalizeVerificationLink(url: string): string {
  try {
    const parsed = new URL(url, publicOrigin());
    const token = parsed.searchParams.get("token");
    if (!token) return url;
    const callbackURL = parsed.searchParams.get("callbackURL") ?? "/";
    return `${publicOrigin()}/verify-email?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent(callbackURL)}`;
  } catch {
    return url;
  }
}

export function normalizeResetPasswordLink(url: string): string {
  try {
    const parsed = new URL(url, publicOrigin());
    const token = parsed.searchParams.get("token");
    if (!token) return url;
    return `${publicOrigin()}/reset-password?token=${encodeURIComponent(token)}`;
  } catch {
    return url;
  }
}
