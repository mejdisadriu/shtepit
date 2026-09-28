import { describe, expect, it } from "vitest";

import { assignableRoles } from "@/lib/authz/roles";
import { inviteMemberSchema } from "@/lib/validation/members";

describe("team invites", () => {
  it("validates invite payload", () => {
    const parsed = inviteMemberSchema.safeParse({
      email: "Agent@Agency.com",
      role: "agent",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("agent@agency.com");
    }
  });

  it("manager can assign up to manager role", () => {
    expect(assignableRoles("manager")).toContain("agent");
    expect(assignableRoles("manager")).not.toContain("owner");
  });
});
