import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import { executeConfirmedPendingAction } from "@/lib/ai/tools/executor";
import { rejectPendingAction } from "@/lib/ai/confirmation";
import { requireOrg } from "@/lib/authz/guards";
import { isAiConfigured } from "@/lib/config/integrations";
import { isAppError, toUserMessage } from "@/lib/errors";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  actionId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> },
) {
  const { orgSlug } = await context.params;

  if (!isAiConfigured()) {
    return NextResponse.json(
      { status: "error", code: "not_configured", message: "AI is not configured." },
      { status: 503 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", code: "invalid_input", message: "Invalid confirmation payload." },
      { status: 422 },
    );
  }

  try {
    const orgContext = await requireOrg(orgSlug, "ai:use");

    if (parsed.data.decision === "reject") {
      rejectPendingAction(parsed.data.actionId, orgContext);
      return NextResponse.json({ status: "rejected", message: "Action cancelled." });
    }

    const { result, trace } = await executeConfirmedPendingAction(
      orgContext,
      parsed.data.actionId,
    );

    if (!result.ok) {
      return NextResponse.json(
        {
          status: "error",
          code: result.code,
          message: result.message,
          toolTrace: [trace],
        },
        { status: result.code === "forbidden" ? 403 : 422 },
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Action completed.",
      data: result.data,
      toolTrace: [trace],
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
