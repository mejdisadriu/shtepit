import "server-only";

import { NextResponse } from "next/server";

import { requireOrg } from "@/lib/authz/guards";
import { countUnreadNotifications, listRecentNotifications } from "@/lib/notifications/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const orgSlug = new URL(request.url).searchParams.get("orgSlug");
  if (!orgSlug) {
    return NextResponse.json({ error: "orgSlug required" }, { status: 400 });
  }

  try {
    const context = await requireOrg(orgSlug, "organization:read");
    const [items, unreadCount] = await Promise.all([
      listRecentNotifications(context.organization.id, context.user.id),
      countUnreadNotifications(context.organization.id, context.user.id),
    ]);

    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
        readAt: item.readAt?.toISOString() ?? null,
      })),
      unreadCount,
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
