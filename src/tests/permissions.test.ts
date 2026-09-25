import { describe, expect, it } from "vitest";

import {
  PERMISSIONS,
  can,
  canAll,
  canAny,
  permissionsFor,
  type Permission,
} from "@/lib/authz/permissions";
import {
  ROLES,
  ROLE_RANK,
  assignableRoles,
  isRole,
  outranks,
  parseRole,
} from "@/lib/authz/roles";

describe("roles", () => {
  it("defines the six roles the product specifies", () => {
    expect(ROLES).toEqual([
      "owner",
      "admin",
      "manager",
      "agent",
      "assistant",
      "viewer",
    ]);
  });

  it("ranks roles strictly, so no two can be confused for equals", () => {
    const ranks = ROLES.map((role) => ROLE_RANK[role]);
    expect(new Set(ranks).size).toBe(ranks.length);
    expect([...ranks].sort((a, b) => b - a)).toEqual(ranks);
  });

  it("falls back to the least privileged role for unrecognised input", () => {
    expect(parseRole("superuser")).toBe("viewer");
    expect(parseRole(undefined)).toBe("viewer");
    expect(parseRole(null)).toBe("viewer");
    expect(parseRole("owner")).toBe("owner");
  });

  it("rejects values that are not roles", () => {
    expect(isRole("owner")).toBe(true);
    expect(isRole("OWNER")).toBe(false);
    expect(isRole(7)).toBe(false);
  });

  it("refuses to let a role act on an equal", () => {
    expect(outranks("admin", "admin")).toBe(false);
    expect(outranks("owner", "admin")).toBe(true);
    expect(outranks("agent", "admin")).toBe(false);
    expect(outranks("manager", "viewer")).toBe(true);
  });

  it("never lets a role assign above itself", () => {
    for (const role of ROLES) {
      for (const assignable of assignableRoles(role)) {
        expect(ROLE_RANK[assignable]).toBeLessThanOrEqual(ROLE_RANK[role]);
      }
    }

    expect(assignableRoles("owner")).toEqual([...ROLES]);
    expect(assignableRoles("viewer")).toEqual(["viewer"]);
    expect(assignableRoles("manager")).not.toContain("admin");
  });
});

describe("permissions", () => {
  it("grants the owner every permission", () => {
    for (const permission of PERMISSIONS) {
      expect(can("owner", permission)).toBe(true);
    }
  });

  it("reserves deleting the organization to the owner", () => {
    for (const role of ROLES) {
      expect(can(role, "organization:delete")).toBe(role === "owner");
    }
  });

  it("lets only owners and admins change roles or remove people", () => {
    const privileged: Permission[] = ["member:update_role", "member:remove"];
    for (const role of ROLES) {
      const expected = role === "owner" || role === "admin";
      expect(canAll(role, privileged)).toBe(expected);
    }
  });

  it("gives every role the ability to see the organization it belongs to", () => {
    for (const role of ROLES) {
      expect(can(role, "organization:read")).toBe(true);
    }
  });

  it("gives agents CRM create and own-client edit, not org admin actions", () => {
    expect(permissionsFor("agent")).toEqual([
      "organization:read",
      "member:read",
      "client:read",
      "client:create",
      "client:update_own",
      "property:read",
      "property:create",
      "property:update_own",
      "deal:read",
      "deal:create",
      "deal:update_own",
      "viewing:read",
      "viewing:create",
      "viewing:update_own",
      "performance:read_own",
      "market_intelligence:read",
      "ai:use",
    ]);
    expect(permissionsFor("viewer")).toEqual([
      "organization:read",
      "member:read",
      "client:read",
      "property:read",
      "deal:read",
      "viewing:read",
    ]);
    expect(canAny("agent", ["organization:update", "client:delete"])).toBe(false);
  });

  it("gives the lower read-only roles read access and nothing more", () => {
    for (const role of ["assistant", "viewer"] as const) {
      expect(canAny(role, ["client:create", "client:update", "client:delete"])).toBe(
        false,
      );
    }
  });

  it("never grants a lower role something a higher role lacks", () => {
    // Permissions are granted explicitly rather than derived from rank, so
    // this invariant is worth asserting rather than assuming.
    for (const permission of PERMISSIONS) {
      const holders = ROLES.filter((role) => can(role, permission));
      const ranks = holders.map((role) => ROLE_RANK[role]);
      const lowestHolder = Math.min(...ranks);

      for (const role of ROLES) {
        if (ROLE_RANK[role] > lowestHolder) {
          expect(can(role, permission)).toBe(true);
        }
      }
    }
  });

  it("returns a copy, so a caller cannot mutate the matrix", () => {
    const list = permissionsFor("viewer");
    list.push("organization:delete");
    expect(permissionsFor("viewer")).not.toContain("organization:delete");
  });
});
