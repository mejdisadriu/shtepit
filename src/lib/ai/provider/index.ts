import "server-only";

import type { AIProvider } from "@/lib/ai/provider/types";
import { createAnthropicProvider } from "@/lib/ai/provider/anthropic";
import { integrationStatus } from "@/lib/config/integrations";
import { NotConfiguredError } from "@/lib/errors";

export type { AIProvider } from "@/lib/ai/provider/types";

export function createAIProvider(): AIProvider {
  const status = integrationStatus("ai");
  if (!status.configured) {
    throw new NotConfiguredError(status.name, status.missing);
  }
  return createAnthropicProvider();
}
