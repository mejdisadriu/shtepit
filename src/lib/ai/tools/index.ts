import "server-only";

import { registerGetPropertyTool } from "@/lib/ai/tools/get-property";
import { registerSearchClientsTool } from "@/lib/ai/tools/search-clients";
import { registerSearchPropertiesTool } from "@/lib/ai/tools/search-properties";
import { registerGenerateTools } from "@/lib/ai/tools/generate-tools";
import { registerMutatingTools } from "@/lib/ai/tools/mutate-tools";
import {
  registerFindClientMatchesTool,
  registerFindPropertyMatchesTool,
  registerGetClientTool,
} from "@/lib/ai/tools/read-tools";
import { registerGetDealTool, registerSearchDealsTool } from "@/lib/ai/tools/deal-tools";

let bootstrapped = false;

/** Registers Phase 6a proof-of-concept tools (idempotent). */
export function ensureAiToolsRegistered(): void {
  if (bootstrapped) return;
  registerSearchClientsTool();
  registerSearchPropertiesTool();
  registerGetPropertyTool();
  registerGetClientTool();
  registerFindClientMatchesTool();
  registerFindPropertyMatchesTool();
  registerGetDealTool();
  registerSearchDealsTool();
  registerMutatingTools();
  registerGenerateTools();
  bootstrapped = true;
}

export function resetAiToolsBootstrapForTests(): void {
  bootstrapped = false;
}
