import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import {
  submitListingReportSchema,
  submitPublicListingReport,
} from "@/lib/platform-admin/mutations/reports";
import { AppError, isAppError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const session = await getSession();
    const parsed = submitListingReportSchema.parse(body);
    await submitPublicListingReport({
      ...parsed,
      reporterUserId: session?.user.id ?? null,
      reporterEmail: parsed.reporterEmail ?? session?.user.email ?? undefined,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json({ error: error.userMessage }, { status: error.status });
    }
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.userMessage }, { status: error.status });
    }
    return NextResponse.json({ error: "Could not submit report." }, { status: 400 });
  }
}