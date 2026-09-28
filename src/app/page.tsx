import { redirect } from "next/navigation";

import { NotConfigured } from "@/components/feedback/not-configured";
import {
  allIntegrationStatuses,
  isAuthConfigured,
} from "@/lib/config/integrations";

export const dynamic = "force-dynamic";

/**
 * Public entry: marketplace browse. Signed-in users use /agency for the CRM.
 */
export default async function RootPage() {
  if (!isAuthConfigured()) {
    return <SetupRequired />;
  }

  redirect("/marketplace");
}

function SetupRequired() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">Shtëpit Business</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
        Finish setting up this instance
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Shtëpit is installed but not yet connected to the services it needs. Nothing
        below is simulated — these are the real variables the application reads at
        startup.
      </p>

      <div className="mt-8">
        <NotConfigured statuses={allIntegrationStatuses()} />
      </div>
    </main>
  );
}
