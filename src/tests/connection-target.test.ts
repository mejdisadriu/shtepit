import { describe, expect, it } from "vitest";

import { databaseConnectionTarget } from "@/lib/db/connection-target";

describe("databaseConnectionTarget", () => {
  it("parses host and database without exposing credentials", () => {
    const target = databaseConnectionTarget(
      "postgresql://user:secr3t@ep-cool-name-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    );
    expect(target).toEqual({
      host: "ep-cool-name-pooler.eu-central-1.aws.neon.tech",
      database: "neondb",
      pooled: true,
    });
  });

  it("marks direct Neon hosts as unpooled", () => {
    const target = databaseConnectionTarget(
      "postgresql://user:pass@ep-cool-name.eu-central-1.aws.neon.tech/neondb",
    );
    expect(target?.pooled).toBe(false);
  });

  it("returns null for invalid URLs", () => {
    expect(databaseConnectionTarget("not-a-url")).toBeNull();
  });
});