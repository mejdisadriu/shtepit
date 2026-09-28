import "server-only";

import { AI_MAX_USER_MESSAGE_LENGTH } from "@/lib/ai/config";
import { integrationStatus } from "@/lib/config/integrations";
import { AppError } from "@/lib/errors";
import { tryDeterministicParse } from "@/lib/marketplace/ai-search/albanian-parse";
import { executePropertySearch } from "@/lib/marketplace/ai-search/execute";
import { interpretWithClaude } from "@/lib/marketplace/ai-search/interpreter";
import { recordAiSearchError, recordDeterministicSkip } from "@/lib/marketplace/ai-search/metrics";
import { buildSearchReply } from "@/lib/marketplace/ai-search/reply";
import {
  applySearchPatch,
  stateHasSearchCriteria,
} from "@/lib/marketplace/ai-search/state";
import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import {
  getSessionState,
  resolveSessionId,
  setSessionState,
} from "@/lib/marketplace/ai-search/session";
import type {
  MarketplaceAiFinderResult,
  MarketplaceAiListingCard,
} from "@/lib/marketplace/ai-finder-types";

function trimMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) {
    throw new AppError("invalid_input", "Describe what kind of property you are looking for.");
  }
  if (trimmed.length > AI_MAX_USER_MESSAGE_LENGTH) {
    throw new AppError("invalid_input", "Message is too long.");
  }
  return trimmed;
}

export async function runMarketplaceAiPropertySearch(options: {
  message: string;
  sessionId?: string;
  signal?: AbortSignal;
}): Promise<
  MarketplaceAiFinderResult & { sessionId?: string; searchState?: PropertySearchState }
> {
  const aiStatus = integrationStatus("ai");

  try {
    const userMessage = trimMessage(options.message);
    const sessionId = resolveSessionId(options.sessionId);
    const prior = getSessionState(sessionId);

    const deterministic = tryDeterministicParse(userMessage, prior);
    let patch = deterministic.patch;
    let language = deterministic.language;

    if (!deterministic.confident) {
      if (!aiStatus.configured) {
        return {
          status: "not_configured",
          message:
            "AI search is temporarily unavailable. You can still use the normal marketplace filters.",
          sessionId,
        };
      }
      const interpreted = await interpretWithClaude(userMessage, prior, options.signal);
      if (!interpreted.usedAi) {
        recordAiSearchError();
        if (!stateHasSearchCriteria(prior)) {
          return {
            status: "error",
            message: "I couldn't understand that search. Try being more specific about city, rent/sale, and budget.",
            sessionId,
          };
        }
      } else {
        patch = interpreted.patch;
        if (patch.replyLanguage) language = patch.replyLanguage;
      }
    } else {
      recordDeterministicSkip();
    }

    if (patch.intent === "ask_clarification") {
      const question =
        patch.clarificationQuestion ??
        (language === "sq"
          ? "Mund të më thuash buxhetin dhe qytetin?"
          : "Can you share your budget and city?");
      return {
        status: "success",
        reply: question,
        listings: [],
        sessionId,
        searchState: prior,
      };
    }

    if (patch.intent === "noop") {
      return {
        status: "success",
        reply:
          language === "sq"
            ? "Më trego çfarë lloj prone kërkon (p.sh. banesë me qira në Prishtinë)."
            : "Tell me what you're looking for (e.g. apartment for rent in Pristina).",
        listings: [],
        sessionId,
        searchState: prior,
      };
    }

    const nextState = applySearchPatch(prior, patch);
    setSessionState(sessionId, nextState);

    if (!stateHasSearchCriteria(nextState)) {
      return {
        status: "success",
        reply:
          language === "sq"
            ? "Më trego qytetin, llojin (banesë/shtëpi) dhe buxhetin që të kërkoj."
            : "Share the city, property type, and budget so I can search.",
        listings: [],
        sessionId,
        searchState: nextState,
      };
    }

    const execution = await executePropertySearch(nextState);
    const listings: MarketplaceAiListingCard[] = execution.listings.map((r) => r.card);

    const reply = buildSearchReply({
      language: nextState.replyLanguage ?? language,
      state: nextState,
      execution,
      clarificationQuestion: patch.clarificationQuestion,
    });

    return {
      status: "success",
      reply,
      listings,
      sessionId,
      searchState: nextState,
    };
  } catch (error) {
    if (error instanceof AppError) {
      return { status: "error", message: error.userMessage };
    }
    recordAiSearchError();
    console.error("[nexa/marketplace-ai-search]", error);
    return {
      status: "error",
      message: "AI search is temporarily unavailable. You can still use the normal filters.",
    };
  }
}
