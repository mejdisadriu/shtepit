import type { Permission } from "@/lib/authz/permissions";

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

export type ToolPermissionRequirement = {
  /** Data permissions required in addition to `ai:use`. */
  permissions: Permission[];
};
