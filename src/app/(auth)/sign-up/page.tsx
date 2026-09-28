import type { Metadata } from "next";
import Link from "next/link";

import { NotConfigured } from "@/components/feedback/not-configured";
import {
  integrationStatus,
  unmetAuthRequirements,
} from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account" };

// Configuration is read per request, never baked into the build output.
export const dynamic = "force-dynamic";

export default function SignUpPage() {
  const unmet = unmetAuthRequirements();
  const emailReady = integrationStatus("email").configured;
  const googleOAuth = isGoogleOAuthConfigured();

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-[-0.015em]">
        Create your account
      </h1>
      <p className="mt-1.5 text-[13px] text-muted-foreground">
        You will confirm your email address before the account becomes active.
      </p>

      <div className="mt-8">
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

      <p className="mt-8 text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
