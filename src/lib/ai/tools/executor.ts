import "server-only";

import { can, canAny } from "@/lib/authz/permissions";
import { recordAuditEvent } from "@/lib/audit/log";
import type { ProviderToolDefinition } from "@/lib/ai/types";
import type {
  RegisteredTool,
  ToolExecutionContext,
  ToolExecutionResult,
} from "@/lib/ai/tools/types";
import { getTool, listRegisteredTools } from "@/lib/ai/tools/registry";
import {
  assertPendingForUser,
  consumePendingAction,
  createPendingAction,
  getPendingAction,
  hashPayload,
} from "@/lib/ai/confirmation";
import { AppError, ForbiddenError, isAppError } from "@/lib/errors";

export type ExecutedTool = {
  name: string;
  ok: boolean;
  durationMs: number;
  errorCode?: string;
  output?: unknown;
};

function assertToolPermissions(
  ctx: ToolExecutionContext,
  tool: RegisteredTool<unknown, unknown>,
): void {
  if (!can(ctx.org.role, "ai:use")) {
    throw new ForbiddenError("You do not have permission to use the AI assistant.");
  }
  if (tool.permissionMode === "any") {
    if (!canAny(ctx.org.role, [...tool.permissions])) {
      throw new ForbiddenError(`You do not have permission to run ${tool.name}.`);
    }
    return;
  }
  for (const permission of tool.permissions) {
    if (!can(ctx.org.role, permission)) {
      throw new ForbiddenError(`You do not have permission to run ${tool.name}.`);
    }
  }
}

export function toolsForProvider(): ProviderToolDefinition[] {
  return listRegisteredTools().map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputJsonSchema,
  }));
}

export async function executeTool(
  ctx: ToolExecutionContext,
  name: string,
  rawInput: unknown,
): Promise<{ result: ToolExecutionResult<unknown>; trace: ExecutedTool }> {
  const started = Date.now();
  const tool = getTool(name);
  if (!tool) {
    const trace: ExecutedTool = {
      name,
      ok: false,
      durationMs: Date.now() - started,
      errorCode: "not_found",
    };
    return {
      result: { ok: false, code: "not_found", message: `Unknown tool: ${name}` },
      trace,
    };
  }

  try {
    assertToolPermissions(ctx, tool);
  } catch (error) {
    const trace: ExecutedTool = {
      name,
      ok: false,
      durationMs: Date.now() - started,
      errorCode: "forbidden",
    };
    if (isAppError(error)) {
      return { result: { ok: false, code: "forbidden", message: error.userMessage }, trace };
    }
    throw error;
  }

  const parsed = tool.inputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const trace: ExecutedTool = {
      name,
      ok: false,
      durationMs: Date.now() - started,
      errorCode: "invalid_input",
    };
    await auditToolCall(ctx, name, false, "invalid_input", Date.now() - started);
    return {
      result: {
        ok: false,
        code: "invalid_input",
        message: parsed.error.issues.map((i) => i.message).join("; "),
      },
      trace,
    };
  }

  try {
    if (tool.requiresConfirmation && !ctx.confirmedPending) {
      const preview = tool.preparePreview
        ? await tool.preparePreview(ctx, parsed.data)
        : `Confirm ${tool.name}`;
      const pending = createPendingAction({
        org: ctx.org,
        toolName: name,
        toolInput: parsed.data,
        preview,
      });
      await recordAuditEvent({
        organizationId: ctx.org.organization.id,
        actorUserId: ctx.org.user.id,
        action: "ai.tool_proposed",
        resourceType: "ai_tool",
        resourceId: name,
        metadata: { actionId: pending.id },
      });
      const data = {
        status: "pending_confirmation" as const,
        actionId: pending.id,
        toolName: name,
        preview: pending.preview,
        expiresAt: new Date(pending.expiresAt).toISOString(),
      };
      const validated = tool.outputSchema.safeParse(data);
      if (!validated.success) {
        throw new AppError("internal", "Tool returned invalid pending payload.");
      }
      const durationMs = Date.now() - started;
      const trace: ExecutedTool = {
        name,
        ok: true,
        durationMs,
        output: validated.data,
      };
      return { result: { ok: true, data: validated.data }, trace };
    }

    if (tool.requiresConfirmation && ctx.confirmedPending) {
      const pending = ctx.confirmedPending;
      if (pending.toolName !== name) {
        throw new AppError("forbidden", "Confirmation does not match this tool.");
      }
      if (hashPayload(name, parsed.data) !== pending.payloadHash) {
        throw new AppError("forbidden", "Confirmation payload mismatch.");
      }
    }

    const data = await tool.execute(ctx, parsed.data);
    const validated = tool.outputSchema.safeParse(data);
    if (!validated.success) {
      throw new AppError("internal", "Tool returned invalid data.");
    }

    const durationMs = Date.now() - started;
    await auditToolCall(ctx, name, true, undefined, durationMs);

    const trace: ExecutedTool = {
      name,
      ok: true,
      durationMs,
      output: validated.data,
    };
    return { result: { ok: true, data: validated.data }, trace };
  } catch (error) {
    const durationMs = Date.now() - started;
    const code = isAppError(error) ? error.code : "internal";
    await auditToolCall(ctx, name, false, code, durationMs);

    const trace: ExecutedTool = {
      name,
      ok: false,
      durationMs,
      errorCode: code,
    };

    if (isAppError(error)) {
      return {
        result: {
          ok: false,
          code: error.code === "forbidden" ? "forbidden" : "internal",
          message: error.userMessage,
        },
        trace,
      };
    }

    return {
      result: { ok: false, code: "internal", message: "Tool execution failed." },
      trace,
    };
  }
}

async function auditToolCall(
  ctx: ToolExecutionContext,
  toolName: string,
  ok: boolean,
  errorCode: string | undefined,
  durationMs: number,
): Promise<void> {
  await recordAuditEvent({
    organizationId: ctx.org.organization.id,
    actorUserId: ctx.org.user.id,
    action: "ai.tool_executed",
    resourceType: "ai_tool",
    resourceId: toolName,
    metadata: { ok, errorCode, durationMs, confirmed: Boolean(ctx.confirmedPending) },
  });
}

export async function executeConfirmedPendingAction(
  org: ToolExecutionContext["org"],
  actionId: string,
): Promise<{ result: ToolExecutionResult<unknown>; trace: ExecutedTool }> {
  const pending = getPendingAction(actionId);
  if (!pending) {
    return {
      result: { ok: false, code: "not_found", message: "Confirmation expired or not found." },
      trace: {
        name: "confirm",
        ok: false,
        durationMs: 0,
        errorCode: "not_found",
      },
    };
  }
  assertPendingForUser(pending, org);
  const result = await executeTool(
    { org, confirmedPending: pending },
    pending.toolName,
    pending.input,
  );
  if (result.result.ok) {
    consumePendingAction(actionId);
  }
  return result;
}
