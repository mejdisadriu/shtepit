import type { Metadata } from "next";
import Link from "next/link";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { NotConfigured } from "@/components/feedback/not-configured";
import {
  integrationStatus,
  unmetAuthRequirements,
} from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  const unmet = unmetAuthRequirements();
  const emailReady = integrationStatus("email").configured;
  const googleOAuth = isGoogleOAuthConfigured();

  return (
    <div className="space-y-8">
      <AuthPageHeader
        title="Create account"
        description="You will confirm your email before your account is active."
      />

      <div>
        {unmet.length > 0 ? (
          <NotConfigured
            statuses={unmet}
            heading="Sign-up is unavailable"
            intro="This instance cannot create accounts until the following is configured."
          />
        ) : (
          <SignUpForm
            emailDeliveryConfigured={emailReady}
            googleOAuth={googleOAuth}
          />
        )}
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
