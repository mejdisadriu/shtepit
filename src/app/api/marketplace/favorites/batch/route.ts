import { NextResponse } from "next/server";
import { z } from "zod";

import { getPublicListingSummariesByIds } from "@/lib/marketplace/queries";

const querySchema = z.object({
  ids: z
    .string()
    .transform((s) =>
      s
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().uuid()).max(48)),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ ids: searchParams.get("ids") ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ items: [] });
  }

  const items = await getPublicListingSummariesByIds(parsed.data.ids);
  return NextResponse.json({ items });
}
