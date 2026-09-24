import { describe, expect, it, vi, beforeEach } from "vitest";

import type { OrgContext } from "@/lib/authz/guards";
import type { AIProvider } from "@/lib/ai/provider/types";
import { runAgentTurn } from "@/lib/ai/pipeline";
import type { ProviderCompletionRequest, ProviderCompletionResult } from "@/lib/ai/types";
import { ensureAiToolsRegistered, resetAiToolsBootstrapForTests } from "@/lib/ai/tools/index";
import { clearToolRegistryForTests } from "@/lib/ai/tools/registry";
import { executeTool } from "@/lib/ai/tools/executor";
import { resetAiRateLimitsForTests } from "@/lib/ai/rate-limit";
import * as auditLog from "@/lib/audit/log";
import * as clientsQueries from "@/lib/crm/queries/clients";
import * as propertyQueries from "@/lib/properties/queries/properties";

const baseContext: OrgContext = {
  user: {
    id: "user-1",
    name: "Test User",
    email: "agent@example.com",
    emailVerified: true,
    image: null,
  },
  organization: {
    id: "org-a",
    name: "Agency A",
    slug: "agency-a",
    logo: null,
  },
  role: "agent",
  membershipId: "mem-1",
};

function viewerContext(): OrgContext {
  return { ...baseContext, role: "viewer" };
}

class MockProvider implements AIProvider {
  readonly id = "mock";
  calls = 0;

  constructor(private readonly steps: ProviderCompletionResult[]) {}

  async completeWithTools(
    request: ProviderCompletionRequest,
  ): Promise<ProviderCompletionResult> {
    void request;
    const step = this.steps[this.calls] ?? this.steps[this.steps.length - 1]!;
    this.calls += 1;
    return step;
  }
}

describe("AI tools", () => {
  beforeEach(() => {
    clearToolRegistryForTests();
    resetAiToolsBootstrapForTests();
    ensureAiToolsRegistered();
    resetAiRateLimitsForTests();
    vi.restoreAllMocks();
    vi.spyOn(auditLog, "recordAuditEvent").mockResolvedValue(undefined);
  });

  it("search_clients rejects invalid input", async () => {
    const { result } = await executeTool({ org: baseContext }, "search_clients", { query: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("invalid_input");
  });

  it("search_clients requires client:read and ai:use", async () => {
    const { result } = await executeTool({ org: viewerContext() }, "search_clients", {
      query: "Ana",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("forbidden");
  });

  it("get_property rejects non-uuid property_id", async () => {
    const { result } = await executeTool({ org: baseContext }, "get_property", {
      property_id: "not-a-uuid",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("invalid_input");
  });

  it("get_property scopes queries to the organization context", async () => {
    const spy = vi.spyOn(propertyQueries, "getPropertyById").mockResolvedValue(null);
    await executeTool({ org: baseContext }, "get_property", {
      property_id: "11111111-1111-4111-8111-111111111111",
    });
    expect(spy).toHaveBeenCalledWith("org-a", "11111111-1111-4111-8111-111111111111");
  });

  it("search_clients passes organization id from context only", async () => {
    const spy = vi.spyOn(clientsQueries, "searchClientsQuick").mockResolvedValue([]);
    await executeTool({ org: baseContext }, "search_clients", { query: "Maria" });
    expect(spy).toHaveBeenCalledWith("org-a", "Maria", 8);
  });

  it("returns not_found for unknown tools", async () => {
    const { result } = await executeTool({ org: baseContext }, "delete_everything", {});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_found");
  });
});

describe("AI pipeline", () => {
  beforeEach(() => {
    clearToolRegistryForTests();
    resetAiToolsBootstrapForTests();
    ensureAiToolsRegistered();
    resetAiRateLimitsForTests();
    vi.restoreAllMocks();
    vi.spyOn(auditLog, "recordAuditEvent").mockResolvedValue(undefined);
  });

  it("runs search_clients then search_properties for a client lookup message", async () => {
    vi.spyOn(clientsQueries, "searchClientsQuick").mockResolvedValue([
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Maria Silva",
        stage: "active",
        email: "maria@example.com",
      },
    ]);
    vi.spyOn(propertyQueries, "listProperties").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });

    const provider = new MockProvider([
      {
        stopReason: "tool_use",
        toolCalls: [
          { id: "t1", name: "search_clients", input: { query: "Maria Silva" } },
        ],
      },
      {
        stopReason: "tool_use",
        toolCalls: [
          { id: "t2", name: "search_properties", input: { query: "apartment", limit: 5 } },
        ],
      },
      { stopReason: "end_turn", text: "Found Maria and related listings." },
    ]);

    const result = await runAgentTurn(baseContext, {
      message: "Find properties for client Maria Silva",
      provider,
    });

    expect(result.status).toBe("success");
    if (result.status !== "success") return;

    expect(result.toolTrace.map((t) => t.name)).toEqual([
      "search_clients",
      "search_properties",
    ]);
    expect(result.toolTrace.every((t) => t.ok)).toBe(true);
        expect(result.evidence.some((e) => e.kind === "confirmed")).toBe(true);
        expect(result.ui).toBeDefined();
  });

  it("blocks viewers without ai:use", async () => {
    await expect(
      runAgentTurn(viewerContext(), {
        message: "Find clients",
        provider: new MockProvider([{ stopReason: "end_turn", text: "nope" }]),
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("enforces rate limits per user", async () => {
    vi.spyOn(clientsQueries, "searchClientsQuick").mockResolvedValue([]);
    const provider = new MockProvider([
      {
        stopReason: "tool_use",
        toolCalls: [{ id: "t1", name: "search_clients", input: { query: "x" } }],
      },
      { stopReason: "end_turn", text: "done" },
    ]);

    process.env.AI_MAX_CALLS_PER_USER_PER_MINUTE = "1";
    const { resetEnvCache } = await import("@/lib/config/env");
    resetEnvCache();

    await runAgentTurn(baseContext, { message: "find client x", provider });
    await expect(
      runAgentTurn(baseContext, { message: "find client y", provider }),
    ).rejects.toMatchObject({ code: "rate_limited" });

    delete process.env.AI_MAX_CALLS_PER_USER_PER_MINUTE;
    resetEnvCache();
  });
});
