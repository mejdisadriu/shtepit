import "server-only";

import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;
const DEFAULT_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export function hashReviewToken(token: string, secret: string): string {
  return createHash("sha256").update(`${secret}:review:${token}`).digest("hex");
}

export function generateReviewToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function reviewInvitationExpiresAt(now = new Date()): Date {
  return new Date(now.getTime() + DEFAULT_TTL_MS);
}

export function isReviewTokenExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}
