import { NextResponse } from "next/server";

import {
  isDevOutboxEnabled,
  latestDevOutboxForEmailFromDisk,
} from "@/lib/email/dev-outbox";

/** Development only — returns the latest undelivered auth email for an address. */
export async function GET(request: Request) {
  if (!isDevOutboxEnabled()) {
    return NextResponse.json({ error: "Not available outside development." }, { status: 404 });
  }

  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Query parameter `email` is required." }, { status: 400 });
  }

  const entry = await latestDevOutboxForEmailFromDisk(email);
  if (!entry) {
    return NextResponse.json(
      {
        found: false,
        hint:
          "No dev outbox entry yet. Use `pnpm dev:auth-link <email>` to mint a fresh verification URL, or sign up again.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    found: true,
    to: entry.to,
    subject: entry.subject,
    url: entry.url,
    recordedAt: entry.recordedAt,
  });
}
