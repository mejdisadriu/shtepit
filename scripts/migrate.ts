/**
 * Applies pending database migrations.
 *
 *   pnpm db:migrate
 *
 * Run this with the same database role the application connects as. The
 * tenancy model depends on that role owning the tables — see
 * docs/adr/0002-tenant-isolation.md.
 */
import postgres from "postgres";

import { runMigrations } from "../src/lib/db/migrations.ts";

const url = process.env.DATABASE_URL;

if (!url) {
  console.error(
    "DATABASE_URL is not set.\n" +
      "Copy .env.example to .env.local and set a PostgreSQL connection string.",
  );
  process.exit(1);
}

const client = postgres(url, { max: 1 });

try {
  const applied = await runMigrations({
    query: async (sql) => (await client.unsafe(sql)) as unknown[],
    exec: async (sql) => {
      await client.unsafe(sql).simple();
    },
  });

  const ran = applied.filter((migration) => !migration.skipped);

  if (ran.length === 0) {
    console.log(`Database is up to date (${applied.length} migrations).`);
  } else {
    for (const migration of ran) {
      console.log(`applied  ${migration.name}`);
    }
    console.log(`\n${ran.length} migration(s) applied.`);
  }
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}
