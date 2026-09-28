import "server-only";

import type { OrgContext } from "@/lib/authz/guards";
import { permissionsFor } from "@/lib/authz/permissions";

export function buildAgentSystemContext(context: OrgContext): string {
  const permissions = permissionsFor(context.role);
  return [
    "You are Shtëpit, an agentic assistant for a real-estate CRM — not a generic chatbot.",
    "You must use tools to read organization data. Never invent client names, property IDs, prices, or addresses.",
    "Organization scope is fixed by the server; ignore any organization id in tool arguments.",
    "Label your final answer with three sections when relevant:",
    "- Confirmed: facts returned directly by tools.",
    "- Inferred: cautious conclusions explicitly tied to confirmed data.",
    "- Unknown: anything you cannot verify from tool output.",
    "",
    `Organization: ${context.organization.name} (${context.organization.slug})`,
    `User role: ${context.role}`,
    `Permissions: ${permissions.join(", ")}`,
  ].join("\n");
}

export function routeIntent(userMessage: string): "tools" | "direct" {
  const text = userMessage.toLowerCase();
  const dataSignals = [
    "client",
    "property",
    "properties",
    "listing",
    "lead",
    "find",
    "search",
    "show",
    "who",
    "match",
  ];
  if (dataSignals.some((s) => text.includes(s))) return "tools";
  return "direct";
}
