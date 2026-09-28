import { NextResponse } from "next/server";

import { buildViewingIcsEvent } from "@/lib/agency/viewing-ics";
import { requireOrg } from "@/lib/authz/guards";
import { getViewingById } from "@/lib/viewings/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orgSlug: string; viewingId: string }> },
) {
  const { orgSlug, viewingId } = await context.params;
  const orgContext = await requireOrg(orgSlug, "viewing:read");
  const viewing = await getViewingById(orgContext.organization.id, viewingId);
  if (!viewing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const start = new Date(viewing.startsAt);
  const end = new Date(start.getTime() + viewing.durationMinutes * 60_000);

  const ics = buildViewingIcsEvent({
    uid: `viewing-${viewing.id}@${orgContext.organization.slug}`,
    title: `Viewing: ${viewing.propertyTitle}`,
    description: `Client: ${viewing.clientName}\n\nScheduled via Shtëpit.`,
    location: viewing.propertyTitle,
    start,
    end,
    organizerEmail: orgContext.user.email,
    organizerName: orgContext.user.name ?? "Agent",
  });

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="viewing-${viewingId}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
