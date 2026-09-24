import type {
  ProviderCompletionRequest,
  ProviderCompletionResult,
  ProviderTextStreamRequest,
} from "@/lib/ai/types";

export interface AIProvider {
  readonly id: string;
  completeWithTools(request: ProviderCompletionRequest): Promise<ProviderCompletionResult>;
  streamText?(request: ProviderTextStreamRequest): AsyncGenerator<string, void, unknown>;
}
