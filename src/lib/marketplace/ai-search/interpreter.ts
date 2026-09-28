import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { aiMaxOutputTokens, aiModelId } from "@/lib/ai/config";
import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import {
  propertySearchIntentSchema,
  type PropertySearchIntentPatch,
  type PropertySearchState,
} from "@/lib/marketplace/ai-search/schema";
import { recordAiSearchUsage } from "@/lib/marketplace/ai-search/metrics";

const INTERPRETER_TOOL = {
  name: "property_search_update",
  description:
    "Apply structured updates to a Kosovo property marketplace search. Never invent listings.",
  input_schema: {
    type: "object",
    properties: {
      intent: { type: "string", enum: ["property_search", "ask_clarification", "noop"] },
      reset: { type: "boolean" },
      transactionType: { type: "string", enum: ["rent", "sale"], nullable: true },
      propertyType: {
        type: "string",
        enum: [
          "apartment",
          "house",
          "villa",
          "townhouse",
          "studio",
          "penthouse",
          "land",
          "office",
          "retail",
          "warehouse",
        ],
        nullable: true,
      },
      city: { type: "string", nullable: true },
      neighborhood: { type: "string", nullable: true },
      minPrice: { type: "number", nullable: true },
      maxPrice: { type: "number", nullable: true },
      bedroomsMin: { type: "integer", nullable: true },
      bedroomsMax: { type: "integer", nullable: true },
      bathroomsMin: { type: "number", nullable: true },
      minSizeSqm: { type: "number", nullable: true },
      maxSizeSqm: { type: "number", nullable: true },
      furnished: { type: "boolean", nullable: true },
      requiredAmenities: {
        type: "array",
        items: {
          type: "string",
          enum: [
            "elevator",
            "balcony",
            "terrace",
            "garden",
            "pool",
            "garage",
            "air_conditioning",
            "heating",
            "fireplace",
            "storage",
            "security",
            "concierge",
            "pet_friendly",
            "wheelchair_access",
          ],
        },
      },
      requireParking: { type: "boolean" },
      freeText: { type: "string", nullable: true },
      sort: { type: "string", enum: ["relevance", "price", "newest"], nullable: true },
      clarificationQuestion: { type: "string", nullable: true },
      replyLanguage: { type: "string", enum: ["sq", "en"] },
    },
    additionalProperties: false,
  },
} as const;

const SYSTEM = `You interpret natural-language property search for Kosovo (Shtëpit marketplace).
Output ONLY via property_search_update. Never list fake properties.
Understand Albanian (Kosovo), informal Albanian, and English. Normalize:
- banesë/apartament → apartment; shtëpi/shpi → house; me qira/qera → rent; për shitje → sale
- 2+1 → bedroomsMin 2; Prishtinë/Prishtina → city Pristina; mijë/mije/000 → multiply thousands for sale prices
Merge with current search state; on corrections (jo, jo deri, ndrysho) REPLACE the relevant field.
If budget is vague ("të lirë") set intent ask_clarification with one short friendly question in user's language.`;

export async function interpretWithClaude(
  message: string,
  currentState: PropertySearchState,
  signal?: AbortSignal,
): Promise<{ patch: PropertySearchIntentPatch; usedAi: true } | { usedAi: false; reason: string }> {
  const aiStatus = integrationStatus("ai");
  if (!aiStatus.configured) {
    return { usedAi: false, reason: "not_configured" };
  }

  const client = new Anthropic({ apiKey: env().ANTHROPIC_API_KEY! });
  const compactState = JSON.stringify(currentState);

  const response = await client.messages.create(
    {
      model: aiModelId(),
      max_tokens: Math.min(512, aiMaxOutputTokens()),
      system: SYSTEM,
      tools: [INTERPRETER_TOOL],
      tool_choice: { type: "tool", name: "property_search_update" },
      messages: [
        {
          role: "user",
          content: `Current search state: ${compactState}\n\nUser message:\n${message}`,
        },
      ],
    },
    { signal },
  );

  recordAiSearchUsage({
    model: aiModelId(),
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    latencyMs: 0,
    source: "interpreter",
  });

  const tool = response.content.find((b) => b.type === "tool_use");
  if (!tool || tool.type !== "tool_use") {
    return { usedAi: false, reason: "no_tool" };
  }

  const parsed = propertySearchIntentSchema.safeParse(tool.input);
  if (!parsed.success) {
    return { usedAi: false, reason: "invalid_tool" };
  }

  return { patch: parsed.data, usedAi: true };
}
