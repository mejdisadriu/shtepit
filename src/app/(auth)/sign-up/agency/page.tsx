import type { Metadata } from "next";
import Link from "next/link";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { NotConfigured } from "@/components/feedback/not-configured";
import { integrationStatus, unmetAuthRequirements } from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignUpForm } from "../sign-up-form";

export const metadata: Metadata = { title: "Agency account" };

export const dynamic = "force-dynamic";

export default function SignUpAgencyPage() {
  const unmet = unmetAuthRequirements();
  const emailReady = integrationStatus("email").configured;
  const googleOAuth = isGoogleOAuthConfigured();

  return (
    <div className="space-y-8">
      <AuthPageHeader
        title="Agency account"
        description="After email confirmation you will set up your organization (Nexa CRM)."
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
            signupIntent="agency"
          />
        )}
      </div>

      <p className="text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in?next=%2Fagency" className="font-medium text-brand hover:underline">
          Sign in to workspace
        </Link>
      </p>
    </div>
  );
}
