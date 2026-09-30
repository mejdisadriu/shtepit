import type { Metadata } from "next";
import Link from "next/link";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { NotConfigured } from "@/components/feedback/not-configured";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { Building2, UserRound } from "lucide-react";

export const metadata: Metadata = { title: "Create account" };

export const dynamic = "force-dynamic";

export default function SignUpChoosePage() {
  const unmet = unmetAuthRequirements();

  if (unmet.length > 0) {
    return (
      <NotConfigured
        statuses={unmet}
        heading="Sign-up is unavailable"
        intro="This instance cannot create accounts until the following is configured."
      />
    );
  }

  return (
    <div className="space-y-8">
      <AuthPageHeader
        title="Create account"
        description="Choose how you want to use Shtepit.com."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-border/80">
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex size-10 items-center justify-center rounded-full bg-brand-subtle text-brand">
              <UserRound className="size-5" aria-hidden />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">Private</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                Save favorites, get alerts, and contact agencies about listings.
              </p>
            </div>
            <Button asChild className="mt-auto w-full">
              <Link href="/sign-up/private">Continue as private</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex size-10 items-center justify-center rounded-full bg-brand-subtle text-brand">
              <Building2 className="size-5" aria-hidden />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">Agency</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                CRM for your team — properties, clients, deals (Nexa workspace).
              </p>
            </div>
            <Button asChild variant="secondary" className="mt-auto w-full">
              <Link href="/sign-up/agency">Continue as agency</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <p className="text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
