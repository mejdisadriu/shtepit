import "server-only";

import type { OrgContext } from "@/lib/authz/guards";
import type { PendingActionRecord } from "@/lib/ai/confirmation";
import type { Permission } from "@/lib/authz/permissions";
import type { z } from "zod";

export type ToolExecutionContext = {
  org: OrgContext;
  /** Set when executing an approved pending mutation. */
  confirmedPending?: PendingActionRecord;
};

export type ToolErrorCode =
  | "invalid_input"
  | "forbidden"
  | "not_found"
  | "internal";

export type ToolExecutionError = {
  ok: false;
  code: ToolErrorCode;
  message: string;
};

export type ToolExecutionSuccess<T> = {
  ok: true;
  data: T;
};

export type ToolExecutionResult<T> = ToolExecutionSuccess<T> | ToolExecutionError;

export type RegisteredTool<TInput, TOutput> = {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  outputSchema: z.ZodType<TOutput>;
  /** Data permissions (org membership and ai:use checked separately). */
  permissions: Permission[];
  permissionMode?: "all" | "any";
  inputJsonSchema: Record<string, unknown>;
  requiresConfirmation?: boolean;
  preparePreview?: (ctx: ToolExecutionContext, input: TInput) => Promise<string>;
  execute: (ctx: ToolExecutionContext, input: TInput) => Promise<TOutput>;
};

export function toolSuccess<T>(data: T): ToolExecutionSuccess<T> {
  return { ok: true, data };
}

export function toolError(
  code: ToolErrorCode,
  message: string,
): ToolExecutionError {
  return { ok: false, code, message };
}
