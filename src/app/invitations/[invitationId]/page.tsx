import Link from "next/link";
import { redirect } from "next/navigation";

import { AcceptInvitationButton } from "./accept-invitation-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { invitations, organizations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ invitationId: string }>;
}) {
  const { invitationId } = await params;
  const session = await getSession();

  const [row] = await getDb()
    .select({
      id: invitations.id,
      email: invitations.email,
      status: invitations.status,
      role: invitations.role,
      orgName: organizations.name,
      orgSlug: organizations.slug,
    })
    .from(invitations)
    .innerJoin(organizations, eq(organizations.id, invitations.organizationId))
    .where(eq(invitations.id, invitationId))
    .limit(1);

  if (!row || row.status !== "pending") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Invitation not found</h1>
        <p className="mt-2 text-[14px] text-muted-foreground">
          This link may have expired or already been used.
        </p>
        <Button asChild className="mt-6" variant="secondary">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    );
  }

  if (!session) {
    redirect(`/sign-in?next=${encodeURIComponent(`/invitations/${invitationId}`)}`);
  }

  if (session.user.email.toLowerCase() !== row.email.toLowerCase()) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Wrong account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px] text-muted-foreground">
            <p>
              This invitation was sent to <strong className="text-foreground">{row.email}</strong>.
              You are signed in as <strong className="text-foreground">{session.user.email}</strong>.
            </p>
            <p>Sign out and sign in with the invited email, then open this link again.</p>
            <Button asChild variant="secondary" size="sm">
              <Link href="/sign-in">Switch account</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Join {row.orgName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-[14px] text-muted-foreground">
            You were invited as <strong className="text-foreground">{row.role ?? "agent"}</strong>.
            Accept to access the agency workspace.
          </p>
          <AcceptInvitationButton invitationId={invitationId} />
        </CardContent>
      </Card>
    </div>
  );
}
