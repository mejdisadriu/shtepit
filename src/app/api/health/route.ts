import { sql } from "drizzle-orm";

import { loadMarketplaceSchemaReadiness } from "@/lib/diagnostics/load-marketplace-schema-readiness";
import { getDb, isDatabaseConfigured } from "@/lib/db/client";

export const dynamic = "force-dynamic";

/**
 * Liveness and readiness probe.
 *
 * Deliberately terse: it reports whether the process can serve traffic, not
 * which variables are set, since it is reachable without authentication.
 */
export async function GET(): Promise<Response> {
  if (!isDatabaseConfigured()) {
    return Response.json({ status: "not_configured" }, { status: 503 });
  }

  try {
    await getDb().execute(sql`SELECT 1`);
    const schema = await loadMarketplaceSchemaReadiness();
    return Response.json({
      status: "ok",
      marketplaceSchemaReady: schema?.marketplaceReady ?? null,
    });
  } catch {
    return Response.json({ status: "degraded" }, { status: 503 });
  }
}
