import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { ROLE_LABELS } from "@/lib/authz/roles";
import { listMembers } from "@/lib/organizations/queries";

export default async function TeamOperationsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "member:read");
  const members = await listMembers(context.organization.id);
  const agents = members.filter((m) =>
    ["owner", "admin", "manager", "agent"].includes(m.role),
  );

  const isLeadership = can(context.role, "client:assign") || can(context.role, "organization:update");

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Team & assignments"
        description="Si ndahet puna në agjenci: kush merr lead-et, kush mban klientët, dhe kush liston pronat."
      />

      {!isLeadership ? (
        <Card>
          <CardContent className="pt-6 text-[13px] text-muted-foreground">
            You see only your own clients and listings. Your manager assigns work using the steps
            below — ask them if something looks unassigned.
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">1. Shto punëtorët (ekipi)</CardTitle>
          <CardDescription>Owner / Admin / Manager ftojnë agjentët me email.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-[13px]">
          <p>
            Shko te{" "}
            <Link href={`/${orgSlug}/settings/members`} className="font-medium text-brand hover:underline">
              Members
            </Link>{" "}
            → <strong>Send invite</strong>. Zgjidh rolin:
          </p>
          <ul className="list-inside list-disc space-y-1 text-muted-foreground">
            <li>
              <strong>Manager</strong> — shefi i ekipit (ndarja e klientëve, lead routing, performance)
            </li>
            <li>
              <strong>Agent</strong> — agjent terreni (klientët & pronat e veta)
            </li>
            <li>
              <strong>Assistant</strong> — mbështetje (pa menaxhim anëtarësh)
            </li>
          </ul>
          <p className="text-muted-foreground">
            Punëtori pranon ftesën nga emaili ose nga linku{" "}
            <code className="text-[12px]">/invitations/…</code> pas sign-in.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">2. Lead-et nga marketplace</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] text-muted-foreground">
          <Link href={`/${orgSlug}/settings/lead-routing`} className="font-medium text-brand hover:underline">
            Lead routing
          </Link>{" "}
          vendos kush merr inquiry-t e reja: listing agent, round-robin në {agents.length} agjentë,
          ose fallback agent.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">3. Klientët</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-[13px] text-muted-foreground">
          <p>
            Te profili i klientit, fusha <strong>Assigned agent</strong> (shefi/manager). Agjentët
            shohin vetëm klientët e tyre, përveç nëse roli lejon të gjithë.
          </p>
          <p>
            Tab <strong>Properties → Share shortlist</strong>: zgjidh match-et, krijo link për
            blerësin (<code className="text-[12px]">/share/…</code>) me feedback interested / maybe /
            pass.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">4. Pronat</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] text-muted-foreground">
          Te detaji i pronës, cakto <strong>Listing agent</strong> — ai shfaqet në marketplace dhe
          merr inquiry default (nëse routing është “listing agent”).
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">5. Monitorimi</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] text-muted-foreground">
          <Link href={`/${orgSlug}/performance/team`} className="font-medium text-brand hover:underline">
            Team performance
          </Link>{" "}
          dhe{" "}
          <Link href={`/${orgSlug}/conversations`} className="font-medium text-brand hover:underline">
            Conversations
          </Link>{" "}
          — shefi sheh inbox-in e të gjithë ekipit; agjenti vetëm thread-et e caktuara. Viewings:
          <strong> Add to calendar (.ics)</strong> në calendar/list dhe te klienti/prona.
        </CardContent>
      </Card>

      <p className="text-[12px] text-muted-foreground">
        Ti je: {ROLE_LABELS[context.role]} · {agents.length} people in sales roles
      </p>
    </div>
  );
}
