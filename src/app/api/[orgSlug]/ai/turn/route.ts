import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import { runAgentTurnSafe } from "@/lib/ai/pipeline";
import { requireOrg } from "@/lib/authz/guards";
import { isAiConfigured, integrationStatus } from "@/lib/config/integrations";
import { isAppError, toUserMessage } from "@/lib/errors";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(4000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> },
) {
  const { orgSlug } = await context.params;

  if (!isAiConfigured()) {
    const status = integrationStatus("ai");
    return NextResponse.json(
      {
        status: "error",
        code: "not_configured",
        message: `${status.name} is not configured.`,
        missing: status.missing,
      },
      { status: 503 },
    );
  }

  let body: z.infer<typeof bodySchema>;
  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          status: "error",
          code: "invalid_input",
          message: "Enter a valid message.",
        },
        { status: 422 },
      );
    }
    body = parsed.data;
  } catch {
    return NextResponse.json(
      { status: "error", code: "invalid_input", message: "Invalid JSON body." },
      { status: 422 },
    );
  }

  try {
    const orgContext = await requireOrg(orgSlug, "ai:use");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);

    try {
      const result = await runAgentTurnSafe(orgContext, {
        message: body.message,
        signal: controller.signal,
      });

      const status = result.status === "success" ? 200 : mapErrorStatus(result.code);
      return NextResponse.json(result, { status });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json(
        {
          status: "error",
          code: error.code,
          message: error.userMessage,
          toolTrace: [],
        },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        status: "error",
        code: "internal",
        message: toUserMessage(error),
        toolTrace: [],
      },
      { status: 500 },
    );
  }
}

function mapErrorStatus(code: string): number {
  switch (code) {
    case "not_configured":
      return 503;
    case "forbidden":
      return 403;
    case "invalid_input":
      return 422;
    case "rate_limited":
      return 429;
    case "timeout":
      return 504;
    default:
      return 500;
  }
}
