import "server-only";

import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { memberships } from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";
import { readStoredObject } from "@/lib/media/service";
import type { OrgContext } from "@/lib/authz/guards";
import { parseRole } from "@/lib/authz/roles";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orgId: string; objectId: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  const { orgId, objectId } = await context.params;

  const [membership] = await getDb()
    .select({
      membershipId: memberships.id,
      role: memberships.role,
      organizationId: memberships.organizationId,
    })
    .from(memberships)
    .where(and(eq(memberships.organizationId, orgId), eq(memberships.userId, session.user.id)))
    .limit(1);

  if (!membership) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const orgContext: OrgContext = {
    user: session.user,
    organization: {
      id: orgId,
      name: "",
      slug: "",
      logo: null,
    },
    role: parseRole(membership.role),
    membershipId: membership.membershipId,
  };

  try {
    const { buffer, mimeType, filename } = await readStoredObject(orgContext, objectId);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, max-age=3600",
        ...(filename ? { "Content-Disposition": `inline; filename="${filename}"` } : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
