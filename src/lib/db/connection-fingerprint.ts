import "server-only";

import { createHash } from "node:crypto";

/** Non-reversible fingerprint for comparing connection targets without exposing secrets. */
export function databaseConnectionFingerprint(connectionString: string): string {
  return createHash("sha256").update(connectionString, "utf8").digest("hex");
}