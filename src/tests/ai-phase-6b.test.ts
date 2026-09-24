import { describe, expect, it, vi, beforeEach } from "vitest";

import type { OrgContext } from "@/lib/authz/guards";
import { resetPendingActionsForTests } from "@/lib/ai/confirmation";
import { executeTool, executeConfirmedPendingAction } from "@/lib/ai/tools/executor";
import { ensureAiToolsRegistered, resetAiToolsBootstrapForTests } from "@/lib/ai/tools/index";
import { clearToolRegistryForTests, getTool } from "@/lib/ai/tools/registry";
import { resetAiRateLimitsForTests } from "@/lib/ai/rate-limit";
import * as auditLog from "@/lib/audit/log";
import * as clientsMutations from "@/lib/crm/mutations/clients";
import * as clientsQueries from "@/lib/crm/queries/clients";
import * as tasksMutations from "@/lib/crm/mutations/tasks";

const ownerContext: OrgContext = {
  user: {
    id: "user-owner",
    name: "Owner",
    email: "owner@example.com",
    emailVerified: true,
    image: null,
  },
  organization: { id: "org-a", name: "A", slug: "agency-a", logo: null },
  role: "owner",
  membershipId: "m1",
};

describe("Phase 6b AI tools", () => {
  beforeEach(() => {
    clearToolRegistryForTests();
    resetAiToolsBootstrapForTests();
    ensureAiToolsRegistered();
    resetAiRateLimitsForTests();
    resetPendingActionsForTests();
    vi.restoreAllMocks();
    vi.spyOn(auditLog, "recordAuditEvent").mockResolvedValue(undefined);
  });

  it("get_client scopes to organization", async () => {
    const spy = vi.spyOn(clientsQueries, "getClientById").mockResolvedValue(null);
    await executeTool({ org: ownerContext }, "get_client", {
      client_id: "11111111-1111-4111-8111-111111111111",
    });
    expect(spy).toHaveBeenCalledWith("org-a", "11111111-1111-4111-8111-111111111111");
  });

  it("update_client returns pending_confirmation without mutating", async () => {
    const updateSpy = vi.spyOn(clientsMutations, "updateClient");
    vi.spyOn(clientsQueries, "getClientById").mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Maria",
      stage: "active",
    } as unknown as Awaited<ReturnType<typeof clientsQueries.getClientById>>);

    const { result } = await executeTool({ org: ownerContext }, "update_client", {
      client_id: "11111111-1111-4111-8111-111111111111",
      requirements: "Needs parking",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect((result.data as { status: string }).status).toBe("pending_confirmation");
    }
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("approve confirmation executes create_task", async () => {
    const createSpy = vi.spyOn(tasksMutations, "createTask").mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
    });

    const pending = await executeTool({ org: ownerContext }, "create_task", {
      title: "Call client back",
    });
    expect(pending.result.ok).toBe(true);
    const actionId = (pending.result as { ok: true; data: { actionId: string } }).data.actionId;

    const confirmed = await executeConfirmedPendingAction(ownerContext, actionId);
    expect(confirmed.result.ok).toBe(true);
    expect(createSpy).toHaveBeenCalled();
  });

  it("registers generate_business_summary with organization:read", () => {
    const tool = getTool("generate_business_summary");
    expect(tool).toBeTruthy();
    expect(tool?.permissions).toContain("organization:read");
  });

  it("viewer without ai:use cannot run tools", async () => {
    const viewer: OrgContext = { ...ownerContext, role: "viewer" };
    const { result } = await executeTool({ org: viewer }, "generate_business_summary", {});
    expect(result.ok).toBe(false);
  });
});
