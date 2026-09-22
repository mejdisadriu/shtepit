import "server-only";

/**
 * Application database handle.
 *
 * This connection owns the tables and therefore bypasses row-level security.
 * It is for the identity layer and for cross-organization reads such as "which
 * organizations does this user belong to?".
 *
 * Tenant data must not be read through it directly — use withOrgContext() in
 * tenant.ts, which drops to the restricted `nexa_app` role.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { NotConfiguredError } from "@/lib/errors";
import { schema } from "./schema";

export type Database = ReturnType<typeof create>;

function create(connectionString: string) {
  const client = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    // Surface connection problems promptly rather than hanging a request.
    connect_timeout: 10,
  });
  return drizzle(client, { schema });
}

// Reused across hot reloads in development, which would otherwise exhaust the
// connection pool.
const globalForDb = globalThis as unknown as { nexaDb?: Database };

export function isDatabaseConfigured(): boolean {
  return integrationStatus("database").configured;
}

/**
 * Returns the database handle, or throws NotConfiguredError when DATABASE_URL
 * is absent. Callers that can render a degraded UI should check
 * isDatabaseConfigured() first.
 */
export function getDb(): Database {
  const status = integrationStatus("database");
  if (!status.configured) {
    throw new NotConfiguredError(status.name, status.missing);
  }

  globalForDb.nexaDb ??= create(env().DATABASE_URL!);
  return globalForDb.nexaDb;
}
