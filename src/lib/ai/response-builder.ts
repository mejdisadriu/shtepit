import "server-only";

import type { AgentTurnSuccess, EvidenceBlock } from "@/lib/ai/types";
import type {
  AgentUiPayload,
  ConfirmationBlock,
  PropertyMatchCard,
  UiBlock,
} from "@/lib/ai/ui-block-types";

type ToolResultSummary = {
  name: string;
  ok: boolean;
  output?: unknown;
};

function formatToolOutput(name: string, output: unknown): string {
  return `Tool ${name} returned:\n${JSON.stringify(output, null, 2)}`;
}

function buildUiBlocks(toolResults: ToolResultSummary[]): AgentUiPayload {
  const blocks: UiBlock[] = [];

  for (const result of toolResults) {
    if (!result.ok || !result.output || typeof result.output !== "object") continue;
    const data = result.output as Record<string, unknown>;

    if (
      (result.name === "find_client_matches" || result.name === "find_property_matches") &&
      Array.isArray(data.propertyMatchCards) &&
      data.propertyMatchCards.length > 0
    ) {
      blocks.push({
        type: "property_match_cards",
        clientId: typeof data.clientId === "string" ? data.clientId : undefined,
        clientName: typeof data.clientName === "string" ? data.clientName : undefined,
        cards: data.propertyMatchCards as PropertyMatchCard[],
      });
    }

    if (data.status === "pending_confirmation" && typeof data.actionId === "string") {
      blocks.push({
        type: "confirmation",
        actionId: data.actionId,
        toolName: String(data.toolName ?? result.name),
        preview: String(data.preview ?? "Confirm this action."),
        expiresAt: String(data.expiresAt ?? ""),
      } satisfies ConfirmationBlock);
    }

    if (
      result.name.startsWith("summarize_") &&
      typeof data.draft === "string"
    ) {
      blocks.push({
        type: "summary_header",
        title: result.name.replace(/_/g, " "),
        body: data.draft,
      });
    }
  }

  return { blocks };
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
    ui: buildUiBlocks(input.toolResults),
  };
}

export function mergeToolTrace(
  response: AgentTurnSuccess,
  trace: AgentTurnSuccess["toolTrace"],
): AgentTurnSuccess {
  return { ...response, toolTrace: trace };
}
