import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/internal/db-diagnostic/route";
import { resetEnvCache } from "@/lib/config/env";
import { databaseConnectionFingerprint } from "@/lib/db/connection-fingerprint";
import {
  dbDiagnosticSecretsMatch,
  readDbDiagnosticSecretFromRequest,
} from "@/lib/diagnostics/db-diagnostic-auth";

const getDbMock = vi.fn();
const isDatabaseConfiguredMock = vi.fn(() => true);

vi.mock("@/lib/db/client", () => ({
  getDb: () => getDbMock(),
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

describe("databaseConnectionFingerprint", () => {
  it("returns sha256 hex of the connection string", () => {
    const url = "postgresql://user:pass@ep.example.neon.tech/neondb?sslmode=require";
    const expected = createHash("sha256").update(url, "utf8").digest("hex");
    expect(databaseConnectionFingerprint(url)).toBe(expected);
  });
});

describe("db-diagnostic auth helpers", () => {
  it("reads bearer token", () => {
    const req = new Request("http://localhost/api/internal/db-diagnostic", {
      headers: { authorization: "Bearer my-secret-token-value" },
    });
    expect(readDbDiagnosticSecretFromRequest(req)).toBe("my-secret-token-value");
  });

  it("reads x-db-diagnostic-secret header", () => {
    const req = new Request("http://localhost/api/internal/db-diagnostic", {
      headers: { "x-db-diagnostic-secret": "header-secret-value" },
    });
    expect(readDbDiagnosticSecretFromRequest(req)).toBe("header-secret-value");
  });

  it("compares secrets with timing-safe equality", () => {
    expect(dbDiagnosticSecretsMatch("same-length-secret!!", "same-length-secret!!")).toBe(
      true,
    );
    expect(dbDiagnosticSecretsMatch("same-length-secret!!", "different-length-sec!")).toBe(
      false,
    );
  });
});

describe("GET /api/internal/db-diagnostic", () => {
  const envBackup = { ...process.env };
  const TEST_SECRET = "diagnostic-test-secret-32chars!";

  afterEach(() => {
    process.env = { ...envBackup };
    resetEnvCache();
    getDbMock.mockReset();
    isDatabaseConfiguredMock.mockReturnValue(true);
  });

  it("returns 404 when DB_DIAGNOSTIC_SECRET is unset", async () => {
    delete process.env.DB_DIAGNOSTIC_SECRET;
    resetEnvCache();
    const res = await GET(new Request("http://localhost/api/internal/db-diagnostic"));
    expect(res.status).toBe(404);
  });

  it("returns 401 when secret is missing", async () => {
    process.env.DB_DIAGNOSTIC_SECRET = TEST_SECRET;
    resetEnvCache();
    const res = await GET(new Request("http://localhost/api/internal/db-diagnostic"));
    expect(res.status).toBe(401);
  });

  it("returns 401 when secret is wrong", async () => {
    process.env.DB_DIAGNOSTIC_SECRET = TEST_SECRET;
    resetEnvCache();
    const res = await GET(
      new Request("http://localhost/api/internal/db-diagnostic", {
        headers: { authorization: "Bearer wrong-secret-value-here!!!!" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("returns identity, fingerprint, and counts when authorized", async () => {
    const dbUrl = "postgresql://diag:diag@localhost:5432/nexa_diag";
    process.env.DATABASE_URL = dbUrl;
    process.env.DB_DIAGNOSTIC_SECRET = TEST_SECRET;
    resetEnvCache();

    const execute = vi
      .fn()
      .mockResolvedValueOnce([
        {
          database_name: "nexa_diag",
          schema_name: "public",
          search_path: '"$user", public',
        },
      ])
      .mockResolvedValueOnce([
        {
          users_count: 3,
          sessions_count: 7,
          storage_objects_count: 12,
          property_media_count: 9,
        },
      ])
      .mockResolvedValueOnce([
        { provider: "local", object_count: 4 },
        { provider: "neon", object_count: 8 },
      ])
      .mockResolvedValueOnce([
        { name: "0020_marketplace_expansion.sql" },
        { name: "0021_platform_admin.sql" },
      ])
      .mockResolvedValueOnce([
        { table_name: "organizations", column_name: "agency_status", exists: true },
        {
          table_name: "properties",
          column_name: "listing_moderation_status",
          exists: true,
        },
        { table_name: "properties", column_name: "listing_visibility", exists: true },
      ]);

    getDbMock.mockReturnValue({ execute });

    const res = await GET(
      new Request("http://localhost/api/internal/db-diagnostic", {
        headers: { authorization: `Bearer ${TEST_SECRET}` },
      }),
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({
      currentDatabase: "nexa_diag",
      currentSchema: "public",
      searchPath: '"$user", public',
      connectionFingerprint: databaseConnectionFingerprint(dbUrl),
      connectionTarget: {
        host: "localhost",
        database: "nexa_diag",
        pooled: false,
      },
      usersCount: 3,
      sessionsCount: 7,
      storageObjectsCount: 12,
      propertyMediaCount: 9,
      storageObjectsCountByProvider: {
        local: 4,
        neon: 8,
      },
      schemaReadiness: {
        appliedMigrations: [
          "0020_marketplace_expansion.sql",
          "0021_platform_admin.sql",
        ],
        pendingMigrations: [],
        columnChecks: [
          { table: "properties", column: "listing_visibility", present: true },
          {
            table: "properties",
            column: "listing_moderation_status",
            present: true,
          },
          { table: "organizations", column: "agency_status", present: true },
        ],
        marketplaceReady: true,
      },
    });
    expect(execute).toHaveBeenCalledTimes(5);
    expect(JSON.stringify(body)).not.toContain("diag:diag");
    expect(JSON.stringify(body)).not.toContain(dbUrl);
  });

  it("returns 500 when a diagnostic query fails without leaking credentials", async () => {
    const dbUrl = "postgresql://diag:diag@localhost:5432/nexa_diag";
    process.env.DATABASE_URL = dbUrl;
    process.env.DB_DIAGNOSTIC_SECRET = TEST_SECRET;
    resetEnvCache();

    const execute = vi
      .fn()
      .mockResolvedValueOnce([
        {
          database_name: "nexa_diag",
          schema_name: "public",
          search_path: '"$user", public',
        },
      ])
      .mockRejectedValueOnce(new Error("relation does not exist"));

    getDbMock.mockReturnValue({ execute });

    const res = await GET(
      new Request("http://localhost/api/internal/db-diagnostic", {
        headers: { authorization: `Bearer ${TEST_SECRET}` },
      }),
    );
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: string };
    expect(body).toEqual({ error: "diagnostic_query_failed" });
    const text = JSON.stringify(body);
    expect(text).not.toContain("diag:diag");
    expect(text).not.toContain(dbUrl);
    expect(text).not.toContain(TEST_SECRET);
  });

  it("does not expose connection string in error responses", async () => {
    process.env.DATABASE_URL = "postgresql://hidden:secr3t@host/db";
    process.env.DB_DIAGNOSTIC_SECRET = TEST_SECRET;
    resetEnvCache();

    getDbMock.mockReturnValue({
      execute: vi.fn().mockRejectedValue(new Error("connection failed")),
    });

    const res = await GET(
      new Request("http://localhost/api/internal/db-diagnostic", {
        headers: { authorization: `Bearer ${TEST_SECRET}` },
      }),
    );
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain("hidden");
    expect(text).not.toContain("secr3t");
    expect(text).not.toContain(TEST_SECRET);
  });
});