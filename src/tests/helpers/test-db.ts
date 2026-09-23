/**
 * In-process PostgreSQL for the test suite.
 *
 * PGlite is real PostgreSQL compiled to WebAssembly, so row-level security,
 * roles, and policies behave exactly as they do in production. That matters:
 * a mock or an SQLite stand-in could not verify the thing these tests exist to
 * verify.
 *
 * The connection runs as a superuser, which would bypass row-level security —
 * which is precisely why tenant queries go through runInOrgContext(), whose
 * first act is SET LOCAL ROLE to the unprivileged `nexa_app`.
 */
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";

import { runMigrations } from "@/lib/db/migrations";
import { schema } from "@/lib/db/schema";

export type TestDatabase = {
  db: ReturnType<typeof drizzle<typeof schema>>;
  client: PGlite;
  close: () => Promise<void>;
};

export async function createTestDatabase(): Promise<TestDatabase> {
  // pg_trgm backs the client search indexes, so the test database must offer
  // it for the migrations to apply as they do in production.
  const client = new PGlite({ extensions: { pg_trgm } });
  await client.waitReady;

  await runMigrations({
    query: async (sql) => {
      const result = await client.query(sql);
      return result.rows as unknown[];
    },
    exec: async (sql) => {
      await client.exec(sql);
    },
  });

  const db = drizzle(client, { schema });

  return {
    db,
    client,
    close: () => client.close(),
  };
}

let counter = 0;
export function testId(prefix: string) {
  counter += 1;
  return `${prefix}_${counter.toString().padStart(4, "0")}`;
}
