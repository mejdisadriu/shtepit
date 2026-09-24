import type { AgentUiPayload } from "@/lib/ai/ui-block-types";

export type EvidenceKind = "confirmed" | "inferred" | "unknown";

export type EvidenceBlock = {
  kind: EvidenceKind;
  text: string;
};

export type AgentToolTraceEntry = {
  name: string;
  ok: boolean;
  durationMs: number;
  errorCode?: string;
};

export type AgentTurnSuccess = {
  status: "success";
  summary: string;
  evidence: EvidenceBlock[];
  toolTrace: AgentToolTraceEntry[];
  ui: AgentUiPayload;
};

export type AgentTurnError = {
  status: "error";
  code: string;
  message: string;
  toolTrace: AgentToolTraceEntry[];
};

export type AgentTurnResult = AgentTurnSuccess | AgentTurnError;

export type AgentMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ProviderToolCall[] }
  | { role: "tool"; toolUseId: string; content: string };

export type ProviderToolCall = {
  id: string;
  name: string;
  input: unknown;
};

export type ProviderToolDefinition = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
};

export type ProviderCompletionRequest = {
  system: string;
  messages: AgentMessage[];
  tools: ProviderToolDefinition[];
  maxTokens: number;
  signal?: AbortSignal;
};

export type ProviderCompletionResult = {
  stopReason: string;
  text?: string;
  toolCalls?: ProviderToolCall[];
};

export type StreamEvent =
  | { type: "phase"; phase: "thinking" | "tool"; tool?: string }
  | { type: "text_delta"; delta: string }
  | { type: "result"; result: AgentTurnResult };

export type ProviderTextStreamRequest = {
  system: string;
  messages: AgentMessage[];
  maxTokens: number;
  signal?: AbortSignal;
};
