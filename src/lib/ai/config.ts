import "server-only";

import { env } from "@/lib/config/env";

export function aiMaxOutputTokens(): number {
  return env().AI_MAX_OUTPUT_TOKENS;
}

export function aiMaxCallsPerUserPerMinute(): number {
  return env().AI_MAX_CALLS_PER_USER_PER_MINUTE;
}

export function aiModelId(): string {
  return env().AI_MODEL;
}

export const AI_MAX_USER_MESSAGE_LENGTH = 4000;
export const AI_MAX_TOOL_LOOP_ITERATIONS = 8;
