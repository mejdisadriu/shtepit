import "server-only";

/**
 * Non-secret connection target metadata for comparing Vercel env against Neon console.
 * Never includes credentials or full connection strings.
 */
export type DatabaseConnectionTarget = {
  host: string;
  database: string;
  /** True when the hostname indicates a pooler endpoint (e.g. Neon `-pooler`). */
  pooled: boolean;
};

export function databaseConnectionTarget(connectionString: string): DatabaseConnectionTarget | null {
  try {
    const url = new URL(connectionString);
    const host = url.hostname;
    const database = url.pathname.replace(/^\//, "") || "(default)";
    const pooled = /-pooler\b/i.test(host) || host.includes("pooler");
    return { host, database, pooled };
  } catch {
    return null;
  }
}