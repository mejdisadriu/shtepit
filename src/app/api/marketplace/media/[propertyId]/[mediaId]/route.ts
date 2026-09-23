import "server-only";

import { NextResponse } from "next/server";

import { readPublicMarketplaceMedia } from "@/lib/media/service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ propertyId: string; mediaId: string }> },
) {
  const { propertyId, mediaId } = await context.params;
  const file = await readPublicMarketplaceMedia(propertyId, mediaId);
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=3600",
      ...(file.filename
        ? { "Content-Disposition": `inline; filename="${file.filename}"` }
        : {}),
    },
  });
}
