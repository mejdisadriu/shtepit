"use client";

/**
 * Browser-side authentication client.
 *
 * Talks to /api/auth on the same origin, so no keys or secrets are ever
 * shipped to the browser.
 */
import { organizationClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { accessControl, roles } from "./access";
import { publicAppOrigin } from "@/lib/config/public-app-url";

const authBaseUrl = publicAppOrigin();

export const authClient = createAuthClient({
  ...(authBaseUrl ? { baseURL: authBaseUrl } : {}),
  plugins: [
    organizationClient({
      ac: accessControl,
      roles,
    }),
  ],
});

export const { signIn, signUp, signOut, useSession, organization } = authClient;
