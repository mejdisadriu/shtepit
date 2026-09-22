/**
 * Minimal forward-only migration runner.
 *
 * Node-only: reads .sql files from disk. Imported by scripts/migrate.ts and by
 * the test harness, never by the application at runtime.
 *
 * It takes a driver rather than a database handle so the same migrations run
 * against the real PostgreSQL driver in development and against the in-process
 * test database in the suite. The two entry points exist because multi-
 * statement scripts and row-returning queries need different handling in most
 * PostgreSQL clients.
 */
import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "migrations");

export type MigrationDriver = {
  /** Runs a single statement and returns its rows. */
  query: (sql: string) => Promise<unknown[]>;
  /** Runs a multi-statement script. */
  exec: (sql: string) => Promise<void>;
};

export type AppliedMigration = { name: string; skipped: boolean };

function quote(value: string) {
  return `'${value.replace(/'/g, "''")}'`;
}

export async function listMigrations(): Promise<string[]> {
  const entries = await readdir(MIGRATIONS_DIR);
  return entries.filter((name) => name.endsWith(".sql")).sort();
}

export async function runMigrations(
  driver: MigrationDriver,
): Promise<AppliedMigration[]> {
  await driver.exec(`
    CREATE TABLE IF NOT EXISTS _nexa_migrations (
      name       text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  const results: AppliedMigration[] = [];

  for (const name of await listMigrations()) {
    const existing = await driver.query(
      `SELECT name FROM _nexa_migrations WHERE name = ${quote(name)}`,
    );

    if (existing.length > 0) {
      results.push({ name, skipped: true });
      continue;
    }

    const sql = await readFile(join(MIGRATIONS_DIR, name), "utf8");
    await driver.exec(sql);
    await driver.exec(
      `INSERT INTO _nexa_migrations (name) VALUES (${quote(name)});`,
    );
    results.push({ name, skipped: false });
  }

  return results;
}
