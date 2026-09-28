import { runMarketplaceAiPropertySearch } from "@/lib/marketplace/ai-search/run";
import {
  assertMarketplaceAiRateLimit,
  marketplaceAiClientKey,
} from "@/lib/marketplace/ai-finder-rate-limit";
import { AppError } from "@/lib/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(4000),
  sessionId: z.string().trim().max(64).optional(),
});

export async function POST(request: Request): Promise<Response> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json(
      { status: "error", message: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { status: "error", message: "Enter what you are looking for." },
      { status: 400 },
    );
  }

  try {
    assertMarketplaceAiRateLimit(marketplaceAiClientKey(request));
  } catch (error) {
    if (error instanceof AppError && error.code === "rate_limited") {
      return Response.json({ status: "error", message: error.userMessage }, { status: 429 });
    }
    throw error;
  }

  const result = await runMarketplaceAiPropertySearch({
    message: parsed.data.message,
    sessionId: parsed.data.sessionId,
    signal: request.signal,
  });

  if (result.status === "not_configured") {
    return Response.json(result, { status: 503 });
  }

  if (result.status === "error") {
    return Response.json(result, { status: 400 });
  }

  return Response.json(result);
}
