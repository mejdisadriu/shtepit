import { afterEach, describe, expect, it, vi } from "vitest";

import {
  env,
  missingProductionEnvKeys,
  normalizeProcessEnv,
  resetEnvCache,
  type ServerEnv,
} from "@/lib/config/env";

const AUTH_SECRET = "a".repeat(32);

function setProductionSmtpBase() {
  vi.stubEnv("NODE_ENV", "production");
  delete process.env.NEXT_PHASE;
  process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/nexa";
  process.env.AUTH_SECRET = AUTH_SECRET;
  process.env.SMTP_HOST = "smtp.example.com";
  process.env.SMTP_USER = "smtp-user";
  process.env.MAIL_FROM = "test@example.com";
}

describe("normalizeProcessEnv SMTP alias", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_PASSWORD;
    delete process.env.DATABASE_URL;
    delete process.env.AUTH_SECRET;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.MAIL_FROM;
    resetEnvCache();
  });

  it("maps SMTP_PASSWORD onto SMTP_PASS before validation", () => {
    delete process.env.SMTP_PASS;
    process.env.SMTP_PASSWORD = "resend-api-key";

    expect(normalizeProcessEnv().SMTP_PASS).toBe("resend-api-key");
  });

  it("prefers SMTP_PASS when both are set", () => {
    process.env.SMTP_PASS = "primary";
    process.env.SMTP_PASSWORD = "alias";

    expect(normalizeProcessEnv().SMTP_PASS).toBe("primary");
  });

  it("treats SMTP_PASSWORD as satisfying production SMTP_PASS requirement", () => {
    setProductionSmtpBase();
    delete process.env.SMTP_PASS;
    process.env.SMTP_PASSWORD = "resend-api-key";

    resetEnvCache();
    expect(() => env()).not.toThrow();
    expect(env().SMTP_PASS).toBe("resend-api-key");
  });

  it("missingProductionEnvKeys flags absent SMTP_PASS", () => {
    const partial = {
      DATABASE_URL: "postgresql://u:p@localhost:5432/nexa",
      AUTH_SECRET: AUTH_SECRET,
      SMTP_HOST: "smtp.example.com",
      SMTP_USER: "user",
      MAIL_FROM: "test@example.com",
      SMTP_PASS: undefined,
    } as ServerEnv;

    expect(missingProductionEnvKeys(partial)).toContain("SMTP_PASS");
  });

  it("missingProductionEnvKeys accepts coalesced SMTP_PASS", () => {
    setProductionSmtpBase();
    delete process.env.SMTP_PASS;
    process.env.SMTP_PASSWORD = "secret";

    resetEnvCache();
    expect(missingProductionEnvKeys(env())).not.toContain("SMTP_PASS");
  });
});
