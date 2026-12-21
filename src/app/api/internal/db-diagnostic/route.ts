import { sql } from "drizzle-orm";

import {
  configuredDbDiagnosticSecret,
  dbDiagnosticSecretsMatch,
  readDbDiagnosticSecretFromRequest,
} from "@/lib/diagnostics/db-diagnostic-auth";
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

type SchemaProbeRow = {
  has_listing_visibility: boolean;
  has_property_promotions: boolean;
  has_platform_staff: boolean;
};

type MigrationRow = {
  name: string;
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

    const schemaProbeRows = (await db.execute(sql`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'properties'
            AND column_name = 'listing_visibility'
        ) AS has_listing_visibility,
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'property_promotions'
        ) AS has_property_promotions,
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'platform_staff'
        ) AS has_platform_staff
    `)) as SchemaProbeRow[];

    const migrationRows = (await db.execute(sql`
      SELECT name
      FROM public._nexa_migrations
      WHERE name IN (
        '0020_marketplace_expansion.sql',
        '0021_platform_admin.sql'
      )
      ORDER BY name
    `)) as MigrationRow[];

    const identity = identityRows[0];
    const counts = countRows[0];
    const schemaProbe = schemaProbeRows[0];
    if (!identity || !counts || !schemaProbe) {
      return noStoreJson({ error: "diagnostic_query_failed" }, 500);
    }

    const storageObjectsCountByProvider: Record<string, number> = {};
    for (const row of providerCountRows) {
      storageObjectsCountByProvider[row.provider] = parseCount(row.object_count);
    }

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
        schema: {
          hasListingVisibility: schemaProbe.has_listing_visibility,
          hasPropertyPromotions: schemaProbe.has_property_promotions,
          hasPlatformStaff: schemaProbe.has_platform_staff,
          recordedMigrations: migrationRows.map((row) => row.name),
        },
      },
      200,
    );
  } catch {
    return noStoreJson({ error: "diagnostic_query_failed" }, 500);
  }
}