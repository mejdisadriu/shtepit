import { describe, expect, it } from "vitest";

import {
  canAssignClients,
  canCreateClient,
  canDeleteClient,
  canUpdateAnyClient,
  canUpdateClient,
} from "@/lib/crm/authorization";

describe("CRM authorization", () => {
  const row = { assignedAgentId: "agent-1" };

  it("lets every role read through client:read permission matrix", () => {
    expect(canCreateClient("viewer")).toBe(false);
    expect(canCreateClient("agent")).toBe(true);
  });

  it("lets agents edit only their assigned clients", () => {
    expect(canUpdateClient("agent", "agent-1", row)).toBe(true);
    expect(canUpdateClient("agent", "agent-2", row)).toBe(false);
    expect(canUpdateAnyClient("agent")).toBe(false);
    expect(canUpdateAnyClient("manager")).toBe(true);
  });

  it("reserves assign and delete to the right roles", () => {
    expect(canAssignClients("manager")).toBe(true);
    expect(canAssignClients("agent")).toBe(false);
    expect(canDeleteClient("admin")).toBe(true);
    expect(canDeleteClient("manager")).toBe(false);
  });
});
