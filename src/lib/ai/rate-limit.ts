import "server-only";

import { aiMaxCallsPerUserPerMinute } from "@/lib/ai/config";
import { AppError } from "@/lib/errors";

type Bucket = { timestamps: number[] };

const globalForRate = globalThis as unknown as {
  nexaAiRateBuckets?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  globalForRate.nexaAiRateBuckets ??= new Map();
  return globalForRate.nexaAiRateBuckets;
}

/** Sliding-window limit per user for AI turn requests (in-memory; replace in production). */
export function assertAiRateLimit(userId: string): void {
  const limit = aiMaxCallsPerUserPerMinute();
  const windowMs = 60_000;
  const now = Date.now();
  const key = userId;
  const bucket = buckets().get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= limit) {
    throw new AppError(
      "rate_limited",
      "Too many AI requests. Please wait a minute and try again.",
    );
  }

  bucket.timestamps.push(now);
  buckets().set(key, bucket);
}

/** Test-only */
export function resetAiRateLimitsForTests(): void {
  buckets().clear();
}
