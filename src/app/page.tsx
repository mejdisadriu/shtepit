import { redirect } from "next/navigation";

import { NotConfigured } from "@/components/feedback/not-configured";
import { getSession } from "@/lib/auth/session";
import { listUserOrganizations } from "@/lib/authz/guards";
import {
  allIntegrationStatuses,
  isAuthConfigured,
} from "@/lib/config/integrations";

// Reads configuration and the session cookie, so it cannot be prerendered —
// a build-time snapshot would freeze whatever state the build machine had.
export const dynamic = "force-dynamic";

/**
 * Entry point. Sends a signed-in user to their organization, an organization-
 * less user to onboarding, and everyone else to sign-in.
 *
 * When the application is not yet configured it says so here rather than
 * redirecting into pages that cannot possibly work.
 */
export default async function RootPage() {
  if (!isAuthConfigured()) {
    return <SetupRequired />;
  }

  const session = await getSession();
  if (!session) redirect("/sign-in");

  const organizations = await listUserOrganizations(session.user.id);
  if (organizations.length === 0) redirect("/organizations/new");

  redirect(`/${organizations[0]!.slug}`);
}

function SetupRequired() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">NEXA</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
        Finish setting up this instance
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        NEXA is installed but not yet connected to the services it needs. Nothing
        below is simulated — these are the real variables the application reads at
        startup.
      </p>

      <div className="mt-8">
        <NotConfigured statuses={allIntegrationStatuses()} />
      </div>
    </main>
  );
}
