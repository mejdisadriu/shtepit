import { afterEach, describe, expect, it } from "vitest";

import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { resetEnvCache } from "@/lib/config/env";

describe("isGoogleOAuthConfigured", () => {
  afterEach(() => {
    resetEnvCache();
  });

  it("is false when credentials are missing", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(isGoogleOAuthConfigured()).toBe(false);
  });

  it("is true when both credentials are set", () => {
    process.env.GOOGLE_CLIENT_ID = "test-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";
    expect(isGoogleOAuthConfigured()).toBe(true);
  });
});
