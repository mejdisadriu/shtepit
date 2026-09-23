import "server-only";

import { registerGetPropertyTool } from "@/lib/ai/tools/get-property";
import { registerSearchClientsTool } from "@/lib/ai/tools/search-clients";
import { registerSearchPropertiesTool } from "@/lib/ai/tools/search-properties";

let bootstrapped = false;

/** Registers Phase 6a proof-of-concept tools (idempotent). */
export function ensureAiToolsRegistered(): void {
  if (bootstrapped) return;
  registerSearchClientsTool();
  registerSearchPropertiesTool();
  registerGetPropertyTool();
  bootstrapped = true;
}

export function resetAiToolsBootstrapForTests(): void {
  bootstrapped = false;
}
