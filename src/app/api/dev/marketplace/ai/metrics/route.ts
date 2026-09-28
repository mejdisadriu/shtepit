import { getAiSearchMetricsSnapshot } from "@/lib/marketplace/ai-search/metrics";

export const dynamic = "force-dynamic";

/** Development-only visibility into AI search cost signals (no message content). */
export async function GET(): Promise<Response> {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "not_available" }, { status: 404 });
  }

  const metrics = getAiSearchMetricsSnapshot();
  return Response.json({
    ...metrics,
    averageInputTokensPerRequest:
      metrics.requests > 0 ? Math.round(metrics.inputTokens / metrics.requests) : 0,
    averageOutputTokensPerRequest:
      metrics.requests > 0 ? Math.round(metrics.outputTokens / metrics.requests) : 0,
  });
}
