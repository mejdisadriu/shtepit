import { describe, expect, it } from "vitest";

import {
  cityFilterVariants,
  detectCityInText,
  resolveKosovoCity,
} from "@/lib/geo/kosovo-cities";

describe("kosovo-cities", () => {
  it("resolves common spellings", () => {
    expect(resolveKosovoCity("ferizaj")).toBe("Ferizaj");
    expect(resolveKosovoCity("Prishtina")).toBe("Prishtinë");
    expect(resolveKosovoCity("Pristina")).toBe("Prishtinë");
  });

  it("detects city in free text", () => {
    expect(detectCityInText("apartment in Ferizaj")).toBe("Ferizaj");
  });

  it("includes legacy variants for SQL filter", () => {
    const variants = cityFilterVariants("Ferizaj");
    expect(variants).toContain("Ferizaj");
    expect(variants).toContain("ferizaj");
  });
});
