import { describe, expect, it } from "vitest";

import { resolveAuthTrustedOrigins, staticAuthTrustedOrigins } from "@/lib/auth/auth-trusted-origins";
import type { ServerEnv } from "@/lib/config/env";

const baseConfig = {
  NODE_ENV: "production",
  APP_URL: "https://www.shtepit.com",
  AUTH_URL: undefined,
} as ServerEnv;

describe("auth trusted origins", () => {
  it("includes www and apex from APP_URL", () => {
    const origins = staticAuthTrustedOrigins(baseConfig);
    expect(origins).toContain("https://www.shtepit.com");
    expect(origins).toContain("https://shtepit.com");
  });

  it("trusts the request host on Vercel custom domains", () => {
    const request = new Request("https://shtepit.com/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        host: "shtepit.com",
        origin: "https://shtepit.com",
        "x-forwarded-host": "shtepit.com",
        "x-forwarded-proto": "https",
      },
    });
    const origins = resolveAuthTrustedOrigins(baseConfig, request);
    expect(origins).toContain("https://shtepit.com");
    expect(origins).toContain("https://www.shtepit.com");
  });
});
