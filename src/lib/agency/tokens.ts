import "server-only";

import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;
const DEFAULT_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export function hashPortalToken(token: string, secret: string, purpose: "owner" | "shortlist"): string {
  return createHash("sha256").update(`${secret}:portal:${purpose}:${token}`).digest("hex");
}

export function generatePortalToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function portalLinkExpiresAt(now = new Date()): Date {
  return new Date(now.getTime() + DEFAULT_TTL_MS);
}

export function isPortalLinkExpired(expiresAt: Date | null, now = new Date()): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() <= now.getTime();
}

export function isPortalLinkRevoked(revokedAt: Date | null): boolean {
  return revokedAt != null;
}
