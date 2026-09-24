import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import { runAgentTurnStream } from "@/lib/ai/pipeline";
import { requireOrg } from "@/lib/authz/guards";
import { isAiConfigured } from "@/lib/config/integrations";
import { isAppError, toUserMessage } from "@/lib/errors";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(4000),
});

function sse(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> },
) {
  const { orgSlug } = await context.params;

  if (!isAiConfigured()) {
    return NextResponse.json(
      { status: "error", code: "not_configured", message: "AI not configured." },
      { status: 503 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", code: "invalid_input", message: "Invalid message." },
      { status: 422 },
    );
  }

  try {
    const orgContext = await requireOrg(orgSlug, "ai:use");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);

    const stream = new ReadableStream({
      async start(streamController) {
        try {
          for await (const event of runAgentTurnStream(orgContext, {
            message: parsed.data.message,
            signal: controller.signal,
          })) {
            streamController.enqueue(new TextEncoder().encode(sse(event)));
          }
        } catch (error) {
          const payload = isAppError(error)
            ? { type: "result", result: { status: "error", code: error.code, message: error.userMessage, toolTrace: [] } }
            : {
                type: "result",
                result: {
                  status: "error",
                  code: "internal",
                  message: toUserMessage(error),
                  toolTrace: [],
                },
              };
          streamController.enqueue(new TextEncoder().encode(sse(payload)));
        } finally {
          clearTimeout(timeout);
          streamController.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json(
        { status: "error", code: error.code, message: error.userMessage },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { status: "error", code: "internal", message: toUserMessage(error) },
      { status: 500 },
    );
  }
}
