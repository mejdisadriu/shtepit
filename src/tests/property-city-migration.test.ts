import { describe, expect, it } from "vitest";

import { planPropertyCityMigration } from "@/lib/geo/property-city-migration";

describe("planPropertyCityMigration", () => {
  it("updates only alias matches and flags unknown cities", () => {
    const plan = planPropertyCityMigration([
      { id: "1", city: "Prishtinë" },
      { id: "2", city: "Pristina" },
      { id: "3", city: "Peja" },
      { id: "4", city: "Unknownville" },
      { id: "5", city: null },
      { id: "6", city: "  " },
    ]);

    expect(plan.alreadyCanonical).toBe(1);
    expect(plan.empty).toBe(2);
    expect(plan.toUpdate).toEqual([
      { id: "2", from: "Pristina", to: "Prishtinë" },
      { id: "3", from: "Peja", to: "Pejë" },
    ]);
    expect(plan.needsReview).toEqual([{ id: "4", city: "Unknownville" }]);
  });
});
