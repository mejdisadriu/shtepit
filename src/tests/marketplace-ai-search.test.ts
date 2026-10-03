import { describe, expect, it } from "vitest";

import { tryDeterministicParse } from "@/lib/marketplace/ai-search/albanian-parse";
import { applySearchPatch, stateHasSearchCriteria } from "@/lib/marketplace/ai-search/state";
import { detectCityInText } from "@/lib/marketplace/ai-search/locations";

describe("Albanian property search parsing", () => {
  it("parses 2+1 rent query in Prishtinë with max price", () => {
    const { patch, confident } = tryDeterministicParse(
      "Dua një banesë 2+1 në Prishtinë deri 600 euro, me parking dhe ballkon.",
      {},
    );
    expect(confident).toBe(true);
    const state = applySearchPatch({}, patch);
    expect(state.city).toBe("Prishtinë");
    expect(state.bedroomsMin).toBe(2);
    expect(state.maxPrice).toBe(600);
    expect(state.transactionType).toBe("rent");
    expect(state.propertyType).toBe("apartment");
    expect(state.requireParking).toBe(true);
    expect(state.requiredAmenities).toContain("balcony");
  });

  it("parses rent query (Ma gjej banesë me qira)", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Ma gjej një banesë me qira në Prishtinë.", {}).patch,
    );
    expect(state.transactionType).toBe("rent");
    expect(state.city).toBe("Prishtinë");
    expect(state.propertyType).toBe("apartment");
  });

  it("parses sale price in thousands (mijë)", () => {
    const { patch } = tryDeterministicParse("Po kërkoj shpi për shitje deri 150 mijë.", {});
    const state = applySearchPatch({}, patch);
    expect(state.transactionType).toBe("sale");
    expect(state.maxPrice).toBe(150_000);
    expect(state.propertyType).toBe("house");
  });

  it("parses house with garden and garage", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Du një shtëpi me 3 dhoma, oborr edhe garazh.", {}).patch,
    );
    expect(state.bedroomsMin).toBe(3);
    expect(state.propertyType).toBe("house");
    expect(state.requiredAmenities).toEqual(expect.arrayContaining(["garden", "garage"]));
  });

  it("accumulates parking on follow-up", () => {
    const first = applySearchPatch(
      {},
      tryDeterministicParse("Dua banesë 2+1 në Prishtinë deri 600 euro.", {}).patch,
    );
    const second = applySearchPatch(
      first,
      tryDeterministicParse("Me parking.", first).patch,
    );
    expect(second.requireParking).toBe(true);
    expect(second.maxPrice).toBe(600);
    expect(second.city).toBe("Prishtinë");
  });

  it("replaces max price on correction (jo, …)", () => {
    const first = applySearchPatch(
      {},
      tryDeterministicParse("Banesë me qira deri 700 euro.", {}).patch,
    );
    const second = applySearchPatch(
      first,
      tryDeterministicParse("Jo, maksimumi 550.", first).patch,
    );
    expect(second.maxPrice).toBe(550);
  });

  it("switches neighborhood on jo, më mirë në …", () => {
    const first = applySearchPatch(
      {},
      tryDeterministicParse("Banesë me qira në Prishtinë deri 600.", {}).patch,
    );
    const second = applySearchPatch(
      first,
      tryDeterministicParse("Jo, më mirë në Dardani.", first).patch,
    );
    expect(second.neighborhood).toBe("Dardania");
    expect(second.maxPrice).toBe(600);
  });

  it("parses cheaper follow-up with explicit cap", () => {
    const first = applySearchPatch(
      {},
      tryDeterministicParse("Banesë me qira deri 800 euro.", {}).patch,
    );
    const second = applySearchPatch(
      first,
      tryDeterministicParse("Diçka më të lirë se 700 euro.", first).patch,
    );
    expect(second.maxPrice).toBe(700);
  });

  it("normalizes Prishtine spellings", () => {
    expect(detectCityInText("n'Prishtinë me qira")).toBe("Prishtinë");
    expect(detectCityInText("ne Prishtine")).toBe("Prishtinë");
  });

  it("asks clarification for vague cheap without budget", () => {
    const { patch } = tryDeterministicParse("Dua banesë të lirë në Prishtinë.", {});
    expect(patch.intent).toBe("ask_clarification");
    expect(patch.clarificationQuestion).toMatch(/buxhet/i);
  });

  it("parses Ulpiana neighborhood", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("A ka naj banesë në Ulpianë me parking?", {}).patch,
    );
    expect(state.neighborhood).toBe("Ulpiana");
    expect(stateHasSearchCriteria(state)).toBe(true);
  });

  it("parses near center as Qendra", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Ma gjej diçka afër qendrës.", {}).patch,
    );
    expect(state.neighborhood).toBe("Qendra");
  });

  it("parses minimum area", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Du me ble banesë 3 dhoma, minimum 80 metra katrorë, me parking.", {})
        .patch,
    );
    expect(state.bedroomsMin).toBe(3);
    expect(state.minSizeSqm).toBe(80);
  });

  it("handles furnished follow-up", () => {
    const base = applySearchPatch(
      {},
      tryDeterministicParse("Banesë me qira në Prishtinë deri 500.", {}).patch,
    );
    const next = applySearchPatch(base, tryDeterministicParse("Me mobilie.", base).patch);
    expect(next.furnished).toBe(true);
  });

  it("requires parking from pa parking nuk bën", () => {
    const base = applySearchPatch(
      {},
      tryDeterministicParse("Banesë me qira në Prishtinë.", {}).patch,
    );
    const next = applySearchPatch(base, tryDeterministicParse("Pa parking nuk bën.", base).patch);
    expect(next.requireParking).toBe(true);
  });

  it("parses 2+1 ose 3+1 bedroom range", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Banesë 2+1 ose 3+1 në Prishtinë.", {}).patch,
    );
    expect(state.bedroomsMin).toBe(2);
    expect(state.bedroomsMax).toBe(3);
  });

  it("normalizes qera as rent", () => {
    const state = applySearchPatch(
      {},
      tryDeterministicParse("Banesa me qera deri 500.", {}).patch,
    );
    expect(state.transactionType).toBe("rent");
  });
});
