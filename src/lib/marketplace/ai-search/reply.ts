import type { PropertySearchExecution } from "@/lib/marketplace/ai-search/execute";
import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import { formatPropertyPrice } from "@/lib/properties/domain";

export function buildSearchReply(options: {
  language: "sq" | "en";
  state: PropertySearchState;
  execution: PropertySearchExecution;
  clarificationQuestion?: string | null;
}): string {
  const { language, state, execution, clarificationQuestion } = options;

  if (clarificationQuestion?.trim()) {
    return clarificationQuestion.trim();
  }

  const count = execution.listings.length;
  const city = state.city ?? (language === "sq" ? "zonën" : "the area");

  if (count === 0) {
    if (language === "sq") {
      return `Nuk gjeta përputhje të saktë për kriteret e tua${state.city ? ` në ${state.city}` : ""}. Provo të rritesh buxhetin ose të zgjerojmë zonën.`;
    }
    return `I couldn't find an exact match${state.city ? ` in ${state.city}` : ""}. Try a higher budget or a wider area.`;
  }

  if (execution.relaxed && execution.relaxedMaxPrice !== undefined && state.maxPrice !== undefined) {
    const orig = formatPropertyPrice(state.maxPrice, "EUR");
    const relaxed = formatPropertyPrice(execution.relaxedMaxPrice, "EUR");
    if (language === "sq") {
      return `Nuk ka përputhje të saktë nën ${orig ?? `${state.maxPrice}€`}. Gjeta ${count} ${count === 1 ? "pronë të ngjashme" : "prona të ngjashme"} deri në ${relaxed ?? execution.relaxedMaxPrice}.`;
    }
    return `Nothing exact under ${orig ?? state.maxPrice}. I found ${count} similar listing${count === 1 ? "" : "s"} up to ${relaxed ?? execution.relaxedMaxPrice}.`;
  }

  if (language === "sq") {
    if (count === 1) return `Po, gjeta 1 pronë që përputhet me kërkesën tënde${state.city ? ` në ${city}` : ""}.`;
    return `Po, gjeta ${count} prona që përputhen me kërkesën tënde${state.city ? ` në ${city}` : ""}.`;
  }

  if (count === 1) return `Found 1 matching property${state.city ? ` in ${state.city}` : ""}.`;
  return `Found ${count} matching properties${state.city ? ` in ${state.city}` : ""}.`;
}
