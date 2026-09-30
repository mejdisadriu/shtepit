import { describe, expect, it, vi } from "vitest";

import { navigateToAddProperty } from "@/lib/marketplace/add-property-flow";

describe("add property flow", () => {
  it("sends private sellers to the public list form without login", () => {
    const push = vi.fn();
    navigateToAddProperty({ push });
    expect(push).toHaveBeenCalledWith("/marketplace/list");
  });
});
