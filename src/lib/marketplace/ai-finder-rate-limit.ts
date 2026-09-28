import "server-only";

import { aiMaxCallsPerUserPerMinute } from "@/lib/ai/config";
import { AppError } from "@/lib/errors";

type Bucket = { timestamps: number[] };

const globalForRate = globalThis as unknown as {
  nexaMarketplaceAiBuckets?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  globalForRate.nexaMarketplaceAiBuckets ??= new Map();
  return globalForRate.nexaMarketplaceAiBuckets;
}

export function marketplaceAiClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `mp-ai:${first}`;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return `mp-ai:${realIp}`;
  return "mp-ai:anonymous";
}

export function assertMarketplaceAiRateLimit(clientKey: string): void {
  const limit = Math.max(6, Math.min(aiMaxCallsPerUserPerMinute(), 20));
  const windowMs = 60_000;
  const now = Date.now();
  const bucket = buckets().get(clientKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= limit) {
    throw new AppError(
      "rate_limited",
      "Too many AI searches. Please wait a minute and try again.",
    );
  }

  bucket.timestamps.push(now);
  buckets().set(clientKey, bucket);
}

/** Test-only */
export function resetMarketplaceAiRateLimitsForTests(): void {
  buckets().clear();
}
