import { NextResponse } from "next/server";

import { processViewingReminders } from "@/lib/notifications/viewing-reminders";

/** Development only — runs property viewing reminder scan once. */
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available outside development." }, { status: 404 });
  }

  const result = await processViewingReminders();
  return NextResponse.json({ ok: true, ...result });
}
