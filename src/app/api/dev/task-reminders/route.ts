import { NextResponse } from "next/server";

import { isDevWhatsAppOutboxEnabled } from "@/lib/whatsapp/dev-outbox";
import { processDueTaskReminders } from "@/lib/notifications/task-reminders";

/** Development only — runs the task reminder scan once (no cron yet). */
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available outside development." }, { status: 404 });
  }

  const result = await processDueTaskReminders();
  return NextResponse.json({
    ok: true,
    devWhatsAppOutbox: isDevWhatsAppOutboxEnabled(),
    ...result,
  });
}
