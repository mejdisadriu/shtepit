import { headers } from "next/headers";
import { NextResponse } from "next/server";

import {
  listingReportSchema,
  submitListingReport,
} from "@/lib/marketplace/listing-reports";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = listingReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    hdrs.get("x-real-ip") ??
    "unknown";

  const result = await submitListingReport(parsed.data, ip);
  if (!result.ok) {
    return NextResponse.json({ error: result.code }, { status: result.code === "not_found" ? 404 : 400 });
  }

  return NextResponse.json({ ok: true });
}