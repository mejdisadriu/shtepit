import type {
  ProviderCompletionRequest,
  ProviderCompletionResult,
} from "@/lib/ai/types";

export interface AIProvider {
  readonly id: string;
  completeWithTools(request: ProviderCompletionRequest): Promise<ProviderCompletionResult>;
}
