import { sql } from "drizzle-orm";

import {
  configuredDbDiagnosticSecret,
  dbDiagnosticSecretsMatch,
  readDbDiagnosticSecretFromRequest,
} from "@/lib/diagnostics/db-diagnostic-auth";
import {
  columnPresenceRowsToChecks,
  evaluateSchemaReadiness,
  MARKETPLACE_REQUIRED_COLUMNS,
  migrationRowsToNames,
} from "@/lib/diagnostics/schema-readiness";
import { env } from "@/lib/config/env";
import { getDb, isDatabaseConfigured } from "@/lib/db/client";
import { databaseConnectionFingerprint } from "@/lib/db/connection-fingerprint";
import { databaseConnectionTarget } from "@/lib/db/connection-target";

export const dynamic = "force-dynamic";

type IdentityRow = {
  database_name: string;
  schema_name: string;
  search_path: string;
};

type CountRow = {
  users_count: string | number | bigint;
  sessions_count: string | number | bigint;
  storage_objects_count: string | number | bigint;
  property_media_count: string | number | bigint;
};

type StorageProviderCountRow = {
  provider: string;
  object_count: string | number | bigint;
};

type MigrationNameRow = {
  name: string;
};

type ColumnPresenceRow = {
  table_name: string;
  column_name: string;
  exists: boolean;
};

function parseCount(value: string | number | bigint): number {
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number") return value;
  return Number.parseInt(value, 10);
}

function noStoreJson(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Temporary, secret-gated database identity probe for production diagnostics.
 * Disabled entirely when DB_DIAGNOSTIC_SECRET is unset (404).
 */
export async function GET(request: Request): Promise<Response> {
  const expectedSecret = configuredDbDiagnosticSecret();
  if (!expectedSecret) {
    return new Response(null, { status: 404 });
  }

  const providedSecret = readDbDiagnosticSecretFromRequest(request);
  if (!providedSecret || !dbDiagnosticSecretsMatch(expectedSecret, providedSecret)) {
    return noStoreJson({ error: "unauthorized" }, 401);
  }

  if (!isDatabaseConfigured()) {
    return noStoreJson({ error: "database_not_configured" }, 503);
  }

  const connectionUrl = env().DATABASE_URL;
  if (!connectionUrl) {
    return noStoreJson({ error: "database_not_configured" }, 503);
  }

  const connectionFingerprint = databaseConnectionFingerprint(connectionUrl);
  const connectionTarget = databaseConnectionTarget(connectionUrl);
  const db = getDb();

  try {
    const identityRows = (await db.execute(sql`
      SELECT
        current_database() AS database_name,
        current_schema() AS schema_name,
        current_setting('search_path') AS search_path
    `)) as IdentityRow[];

    const countRows = (await db.execute(sql`
      SELECT
        (SELECT count(*) FROM public.users) AS users_count,
        (SELECT count(*) FROM public.sessions) AS sessions_count,
        (SELECT count(*) FROM public.storage_objects) AS storage_objects_count,
        (SELECT count(*) FROM public.property_media) AS property_media_count
    `)) as CountRow[];

    const providerCountRows = (await db.execute(sql`
      SELECT provider, count(*) AS object_count
      FROM public.storage_objects
      GROUP BY provider
      ORDER BY provider
    `)) as StorageProviderCountRow[];

    let migrationRows: MigrationNameRow[] = [];
    let columnPresenceRows: ColumnPresenceRow[] = [];
    try {
      migrationRows = (await db.execute(sql`
        SELECT name FROM public._nexa_migrations ORDER BY name
      `)) as MigrationNameRow[];
    } catch {
      migrationRows = [];
    }

    const columnLiterals = MARKETPLACE_REQUIRED_COLUMNS.map(
      (c) => sql`(${c.table}, ${c.column})`,
    );
    try {
      columnPresenceRows = (await db.execute(sql`
        WITH required(table_name, column_name) AS (
          VALUES ${sql.join(columnLiterals, sql`, `)}
        )
        SELECT
          r.table_name,
          r.column_name,
          EXISTS (
            SELECT 1
            FROM information_schema.columns c
            WHERE c.table_schema = 'public'
              AND c.table_name = r.table_name
              AND c.column_name = r.column_name
          ) AS exists
        FROM required r
        ORDER BY r.table_name, r.column_name
      `)) as ColumnPresenceRow[];
    } catch {
      columnPresenceRows = [];
    }

    const identity = identityRows[0];
    const counts = countRows[0];
    if (!identity || !counts) {
      return noStoreJson({ error: "diagnostic_query_failed" }, 500);
    }

    const storageObjectsCountByProvider: Record<string, number> = {};
    for (const row of providerCountRows) {
      storageObjectsCountByProvider[row.provider] = parseCount(row.object_count);
    }

    const schemaReadiness = evaluateSchemaReadiness({
      appliedMigrations: migrationRowsToNames(migrationRows),
      columnChecks: columnPresenceRowsToChecks(columnPresenceRows),
    });

    return noStoreJson(
      {
        currentDatabase: identity.database_name,
        currentSchema: identity.schema_name,
        searchPath: identity.search_path,
        connectionFingerprint,
        connectionTarget,
        usersCount: parseCount(counts.users_count),
        sessionsCount: parseCount(counts.sessions_count),
        storageObjectsCount: parseCount(counts.storage_objects_count),
        propertyMediaCount: parseCount(counts.property_media_count),
        storageObjectsCountByProvider,
        schemaReadiness,
      },
      200,
    );
  } catch {
    return noStoreJson({ error: "diagnostic_query_failed" }, 500);
  }
}