import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import type { AIProvider } from "@/lib/ai/provider/types";
import type {
  AgentMessage,
  ProviderCompletionRequest,
  ProviderCompletionResult,
  ProviderToolCall,
  ProviderTextStreamRequest,
} from "@/lib/ai/types";
import { aiModelId } from "@/lib/ai/config";
import { env } from "@/lib/config/env";
import { AppError } from "@/lib/errors";

function mapMessages(messages: AgentMessage[]): Anthropic.MessageParam[] {
  const out: Anthropic.MessageParam[] = [];

  for (const message of messages) {
    if (message.role === "user") {
      out.push({ role: "user", content: message.content });
      continue;
    }

    if (message.role === "assistant") {
      const blocks: Anthropic.ContentBlockParam[] = [];
      if (message.content.trim()) {
        blocks.push({ type: "text", text: message.content });
      }
      for (const call of message.toolCalls ?? []) {
        blocks.push({
          type: "tool_use",
          id: call.id,
          name: call.name,
          input: call.input as Record<string, unknown>,
        });
      }
      if (blocks.length > 0) {
        out.push({ role: "assistant", content: blocks });
      }
      continue;
    }

    if (message.role === "tool") {
      out.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: message.toolUseId,
            content: message.content,
          },
        ],
      });
    }
  }

  return out;
}

export class AnthropicProvider implements AIProvider {
  readonly id = "anthropic";

  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async completeWithTools(
    request: ProviderCompletionRequest,
  ): Promise<ProviderCompletionResult> {
    const tools = request.tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
    }));

    try {
      const response = await this.client.messages.create(
        {
          model: aiModelId(),
          max_tokens: request.maxTokens,
          system: request.system,
          messages: mapMessages(request.messages),
          tools,
        },
        { signal: request.signal },
      );

      const toolCalls: ProviderToolCall[] = [];
      let text = "";

      for (const block of response.content) {
        if (block.type === "text") text += block.text;
        if (block.type === "tool_use") {
          toolCalls.push({
            id: block.id,
            name: block.name,
            input: block.input,
          });
        }
      }

      return {
        stopReason: response.stop_reason ?? "end_turn",
        text: text.trim() || undefined,
        toolCalls,
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("timeout", "The AI request timed out. Please try again.", {
          status: 504,
        });
      }
      const message = error instanceof Error ? error.message : "AI provider error";
      if (/timeout/i.test(message)) {
        throw new AppError("timeout", "The AI request timed out. Please try again.", {
          status: 504,
        });
      }
      throw new AppError("internal", "The AI service failed. Please try again later.", {
        cause: error,
        message,
      });
    }
  }

  async *streamText(request: ProviderTextStreamRequest): AsyncGenerator<string, void, unknown> {
    const stream = await this.client.messages.stream({
      model: aiModelId(),
      max_tokens: request.maxTokens,
      system: request.system,
      messages: request.messages
        .filter(
          (m): m is Extract<AgentMessage, { role: "user" | "assistant" }> =>
            m.role === "user" || m.role === "assistant",
        )
        .map((m) => ({
          role: m.role,
          content: m.content,
        })),
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield event.delta.text;
      }
    }
  }
}

export function createAnthropicProvider(): AnthropicProvider {
  const key = env().ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  return new AnthropicProvider(key);
}
