import "server-only";

import type { OrgContext } from "@/lib/authz/guards";
import type { AIProvider } from "@/lib/ai/provider/types";
import {
  AI_MAX_TOOL_LOOP_ITERATIONS,
  AI_MAX_USER_MESSAGE_LENGTH,
  aiMaxOutputTokens,
} from "@/lib/ai/config";
import { buildAgentSystemContext, routeIntent } from "@/lib/ai/context-builder";
import { createAIProvider } from "@/lib/ai/provider/index";
import { assertAiRateLimit } from "@/lib/ai/rate-limit";
import { buildAgentResponse, mergeToolTrace } from "@/lib/ai/response-builder";
import type {
  AgentMessage,
  AgentTurnResult,
  StreamEvent,
} from "@/lib/ai/types";
import { ensureAiToolsRegistered } from "@/lib/ai/tools/index";
import { executeTool, toolsForProvider, type ExecutedTool } from "@/lib/ai/tools/executor";
import { can } from "@/lib/authz/permissions";
import { AppError, ForbiddenError, isAppError, toUserMessage } from "@/lib/errors";

export type RunAgentTurnOptions = {
  message: string;
  provider?: AIProvider;
  signal?: AbortSignal;
};

function trimMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) {
    throw new AppError("invalid_input", "Enter a message for the assistant.");
  }
  if (trimmed.length > AI_MAX_USER_MESSAGE_LENGTH) {
    throw new AppError("invalid_input", "Message is too long.");
  }
  return trimmed;
}

function toolResultMessage(name: string, payload: unknown): string {
  return JSON.stringify({ tool: name, result: payload });
}

export async function runAgentTurn(
  context: OrgContext,
  options: RunAgentTurnOptions,
): Promise<AgentTurnResult> {
  if (!can(context.role, "ai:use")) {
    throw new ForbiddenError("You do not have permission to use the AI assistant.");
  }

  assertAiRateLimit(context.user.id);
  ensureAiToolsRegistered();

  const userMessage = trimMessage(options.message);
  const provider = options.provider ?? createAIProvider();
  const system = buildAgentSystemContext(context);
  const tools = toolsForProvider();

  const messages: AgentMessage[] = [{ role: "user", content: userMessage }];
  const trace: ExecutedTool[] = [];
  const toolSummaries: { name: string; ok: boolean; output?: unknown }[] = [];

  const intent = routeIntent(userMessage);
  if (intent === "direct") {
    messages.push({
      role: "user",
      content:
        "If this question needs workspace data, call the appropriate tools before answering.",
    });
  }

  let modelText: string | undefined;

  for (let step = 0; step < AI_MAX_TOOL_LOOP_ITERATIONS; step += 1) {
    const completion = await provider.completeWithTools({
      system,
      messages,
      tools,
      maxTokens: aiMaxOutputTokens(),
      signal: options.signal,
    });

    const toolCalls = completion.toolCalls ?? [];
    if (toolCalls.length === 0) {
      modelText = completion.text;
      break;
    }

    messages.push({
      role: "assistant",
      content: completion.text ?? "",
      toolCalls,
    });

    for (const call of toolCalls) {
      const { result, trace: entry } = await executeTool(
        { org: context },
        call.name,
        call.input,
      );
      trace.push(entry);

      if (result.ok) {
        toolSummaries.push({ name: call.name, ok: true, output: result.data });
        messages.push({
          role: "tool",
          toolUseId: call.id,
          content: toolResultMessage(call.name, result.data),
        });
      } else {
        toolSummaries.push({ name: call.name, ok: false });
        messages.push({
          role: "tool",
          toolUseId: call.id,
          content: `Error: ${result.message}`,
        });
      }
    }
  }

  const built = buildAgentResponse({ modelText, toolResults: toolSummaries });
  const success = mergeToolTrace(built, trace.map((t) => ({
    name: t.name,
    ok: t.ok,
    durationMs: t.durationMs,
    errorCode: t.errorCode,
  })));

  return success;
}

export async function* runAgentTurnStream(
  context: OrgContext,
  options: RunAgentTurnOptions,
): AsyncGenerator<StreamEvent, void, unknown> {
  yield { type: "phase", phase: "thinking" };

  let result: AgentTurnResult;
  try {
    result = await runAgentTurn(context, options);
  } catch (error) {
    result = isAppError(error)
      ? {
          status: "error",
          code: error.code,
          message: error.userMessage,
          toolTrace: [],
        }
      : {
          status: "error",
          code: "internal",
          message: toUserMessage(error),
          toolTrace: [],
        };
  }

  if (result.status === "success") {
    const provider = options.provider ?? createAIProvider();
    let streamed = false;
    if (provider.streamText) {
      try {
        for await (const delta of provider.streamText({
          system:
            "Write a concise summary for the workspace user. Do not invent facts beyond the context.",
          messages: [
            {
              role: "user",
              content: `${result.summary}\n\nEvidence:\n${result.evidence
                .slice(0, 4)
                .map((e) => e.text)
                .join("\n")}`,
            },
          ],
          maxTokens: Math.min(512, aiMaxOutputTokens()),
          signal: options.signal,
        })) {
          streamed = true;
          yield { type: "text_delta", delta };
        }
      } catch {
        streamed = false;
      }
    }
    if (!streamed) {
      yield { type: "text_delta", delta: result.summary };
    }
  }

  yield { type: "result", result };
}

export async function runAgentTurnSafe(
  context: OrgContext,
  options: RunAgentTurnOptions,
): Promise<AgentTurnResult> {
  try {
    return await runAgentTurn(context, options);
  } catch (error) {
    if (isAppError(error)) {
      return {
        status: "error",
        code: error.code,
        message: error.userMessage,
        toolTrace: [],
      };
    }
    return {
      status: "error",
      code: "internal",
      message: toUserMessage(error),
      toolTrace: [],
    };
  }
}
