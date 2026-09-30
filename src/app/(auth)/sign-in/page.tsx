import type { Metadata } from "next";
import Link from "next/link";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { NotConfigured } from "@/components/feedback/not-configured";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const unmet = unmetAuthRequirements();
  const { next, reset } = await searchParams;
  const googleOAuth = isGoogleOAuthConfigured();

  return (
    <div className="space-y-8">
      <AuthPageHeader title="Sign in" description="Welcome back. Enter your details to continue." />

      <div>
        {unmet.length > 0 ? (
          <NotConfigured
            statuses={unmet}
            heading="Sign-in is unavailable"
            intro="This instance cannot authenticate anyone until the following is configured."
          />
        ) : (
          <SignInForm
            next={next}
            googleOAuth={googleOAuth}
            passwordResetSuccess={reset === "1"}
          />
        )}
      </div>

      <p className="text-[13px] text-muted-foreground">
        No account yet?{" "}
        <Link href="/sign-up" className="font-medium text-brand hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
