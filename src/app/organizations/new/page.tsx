import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { NotConfigured } from "@/components/feedback/not-configured";
import { getSession } from "@/lib/auth/session";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { CreateOrganizationForm } from "./create-form";

export const metadata: Metadata = { title: "Create organization" };

// Configuration is read per request, never baked into the build output.
export const dynamic = "force-dynamic";

export default async function NewOrganizationPage() {
  const unmet = unmetAuthRequirements();

  if (unmet.length > 0) {
    return (
      <main className="mx-auto w-full max-w-lg px-6 py-16">
        <NotConfigured statuses={unmet} />
      </main>
    );
  }

  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Forganizations%2Fnew");

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-16">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">Shtëpit</p>
      <h1 className="mt-3 text-xl font-semibold tracking-[-0.015em]">
        Create your organization
      </h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        An organization holds your team, clients, and properties. Everything
        inside it is isolated from every other organization.
      </p>

      <div className="mt-8">
        <CreateOrganizationForm />
      </div>
    </main>
  );
}
