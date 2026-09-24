import { NextResponse } from "next/server";

import { processNotaryAppointmentReminders } from "@/lib/notifications/notary-reminders";

/** Development only — runs notary appointment reminder scan once. */
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available outside development." }, { status: 404 });
  }

  const result = await processNotaryAppointmentReminders();
  return NextResponse.json({ ok: true, ...result });
}
