import "server-only";

import { timingSafeEqual } from "node:crypto";

import { env } from "@/lib/config/env";

export function configuredDbDiagnosticSecret(): string | undefined {
  const secret = env().DB_DIAGNOSTIC_SECRET?.trim();
  return secret && secret.length > 0 ? secret : undefined;
}

export function readDbDiagnosticSecretFromRequest(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice("Bearer ".length).trim();
    if (token.length > 0) return token;
  }

  const header = request.headers.get("x-db-diagnostic-secret")?.trim();
  return header && header.length > 0 ? header : null;
}

export function dbDiagnosticSecretsMatch(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}