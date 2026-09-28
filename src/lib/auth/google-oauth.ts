import "server-only";

import { env } from "@/lib/config/env";

/** True when both Google OAuth credentials are present (optional integration). */
export function isGoogleOAuthConfigured(): boolean {
  const config = env();
  return Boolean(
    config.GOOGLE_CLIENT_ID?.trim() && config.GOOGLE_CLIENT_SECRET?.trim(),
  );
}
