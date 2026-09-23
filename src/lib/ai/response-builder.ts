import "server-only";

import type { AgentTurnSuccess, EvidenceBlock } from "@/lib/ai/types";

type ToolResultSummary = {
  name: string;
  ok: boolean;
  output?: unknown;
};

function formatToolOutput(name: string, output: unknown): string {
  return `Tool ${name} returned:\n${JSON.stringify(output, null, 2)}`;
}

export function buildAgentResponse(input: {
  modelText?: string;
  toolResults: ToolResultSummary[];
}): AgentTurnSuccess {
  const confirmed: EvidenceBlock[] = [];
  const unknown: EvidenceBlock[] = [];

  for (const result of input.toolResults) {
    if (result.ok && result.output !== undefined) {
      confirmed.push({
        kind: "confirmed",
        text: formatToolOutput(result.name, result.output),
      });
    } else if (!result.ok) {
      unknown.push({
        kind: "unknown",
        text: `Tool ${result.name} did not return usable data.`,
      });
    }
  }

  const inferred: EvidenceBlock[] = [];
  if (input.modelText?.trim()) {
    inferred.push({
      kind: "inferred",
      text: input.modelText.trim(),
    });
  }

  const summary =
    input.modelText?.trim() ||
    (confirmed.length > 0
      ? "Here is what I found in your workspace data."
      : "I could not confirm any data from your workspace for that request.");

  return {
    status: "success",
    summary,
    evidence: [...confirmed, ...inferred, ...unknown],
    toolTrace: [],
  };
}

export function mergeToolTrace(
  response: AgentTurnSuccess,
  trace: AgentTurnSuccess["toolTrace"],
): AgentTurnSuccess {
  return { ...response, toolTrace: trace };
}
