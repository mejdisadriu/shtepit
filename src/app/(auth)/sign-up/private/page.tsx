import type { Metadata } from "next";
import Link from "next/link";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { NotConfigured } from "@/components/feedback/not-configured";
import { integrationStatus, unmetAuthRequirements } from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignUpForm } from "../sign-up-form";

export const metadata: Metadata = { title: "Private account" };

export const dynamic = "force-dynamic";

export default async function SignUpPrivatePage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const unmet = unmetAuthRequirements();
  const emailReady = integrationStatus("email").configured;
  const googleOAuth = isGoogleOAuthConfigured();
  const params = await searchParams;
  const defaultEmail = params.email?.trim() ?? "";

  return (
    <div className="space-y-8">
      <AuthPageHeader
        title="Private account"
        description="For buyers and renters browsing Shtepit.com."
      />

      <p className="text-[13px] text-muted-foreground">
        <Link href="/sign-up" className="font-medium text-brand hover:underline">
          ← Change account type
        </Link>
      </p>

      <div>
        {unmet.length > 0 ? (
          <NotConfigured statuses={unmet} heading="Sign-up is unavailable" intro="" />
        ) : (
          <SignUpForm
            emailDeliveryConfigured={emailReady}
            googleOAuth={googleOAuth}
            signupIntent="private"
            defaultEmail={defaultEmail}
          />
        )}
      </div>

      <p className="text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in?next=%2Faccount" className="font-medium text-brand hover:underline">
          Hyr në panelin tënd
        </Link>
      </p>
    </div>
  );
}
