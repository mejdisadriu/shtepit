import "server-only";

import { sql } from "drizzle-orm";

import {
  columnPresenceRowsToChecks,
  evaluateSchemaReadiness,
  MARKETPLACE_REQUIRED_COLUMNS,
  migrationRowsToNames,
  type SchemaReadinessReport,
} from "@/lib/diagnostics/schema-readiness";
import { getDb, isDatabaseConfigured } from "@/lib/db/client";

type MigrationNameRow = { name: string };

type ColumnPresenceRow = {
  table_name: string;
  column_name: string;
  exists: boolean;
};

/** Loads migration + column checks needed for marketplace listing pages. */
export async function loadMarketplaceSchemaReadiness(): Promise<SchemaReadinessReport | null> {
  if (!isDatabaseConfigured()) return null;

  const db = getDb();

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

  return evaluateSchemaReadiness({
    appliedMigrations: migrationRowsToNames(migrationRows),
    columnChecks: columnPresenceRowsToChecks(columnPresenceRows),
  });
}