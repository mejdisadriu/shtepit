/**
 * Production schema checks for marketplace deploys (Phase 38 / migration 0021).
 */

/** Migrations that must be applied before the current app revision can serve marketplace pages. */
export const REQUIRED_MARKETPLACE_MIGRATIONS = [
  "0020_marketplace_expansion.sql",
  "0021_platform_admin.sql",
] as const;

export type SchemaReadinessColumnCheck = {
  table: string;
  column: string;
  present: boolean;
};

export type SchemaReadinessReport = {
  appliedMigrations: string[];
  pendingMigrations: string[];
  columnChecks: SchemaReadinessColumnCheck[];
  marketplaceReady: boolean;
};

type MigrationRow = { name: string };

type ColumnRow = { table_name: string; column_name: string; exists: boolean };

export const MARKETPLACE_REQUIRED_COLUMNS: { table: string; column: string }[] = [
  { table: "properties", column: "listing_visibility" },
  { table: "properties", column: "listing_moderation_status" },
  { table: "organizations", column: "agency_status" },
];

export function evaluateSchemaReadiness(input: {
  appliedMigrations: string[];
  columnChecks: SchemaReadinessColumnCheck[];
}): SchemaReadinessReport {
  const appliedSet = new Set(input.appliedMigrations);
  const pendingMigrations = REQUIRED_MARKETPLACE_MIGRATIONS.filter(
    (name) => !appliedSet.has(name),
  );
  const columnsOk = input.columnChecks.every((c) => c.present);
  const marketplaceReady = pendingMigrations.length === 0 && columnsOk;

  return {
    appliedMigrations: [...input.appliedMigrations].sort(),
    pendingMigrations: [...pendingMigrations],
    columnChecks: input.columnChecks,
    marketplaceReady,
  };
}

export function migrationRowsToNames(rows: MigrationRow[]): string[] {
  return rows.map((r) => r.name).filter(Boolean);
}

export function columnPresenceRowsToChecks(rows: ColumnRow[]): SchemaReadinessColumnCheck[] {
  return MARKETPLACE_REQUIRED_COLUMNS.map((req) => {
    const hit = rows.find(
      (r) => r.table_name === req.table && r.column_name === req.column,
    );
    return {
      table: req.table,
      column: req.column,
      present: Boolean(hit?.exists),
    };
  });
}