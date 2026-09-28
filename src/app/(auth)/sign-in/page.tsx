import type { Metadata } from "next";
import Link from "next/link";

import { NotConfigured } from "@/components/feedback/not-configured";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { isGoogleOAuthConfigured } from "@/lib/auth/google-oauth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

// Configuration is read per request, never baked into the build output.
export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const unmet = unmetAuthRequirements();
  const { next } = await searchParams;
  const googleOAuth = isGoogleOAuthConfigured();

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-[-0.015em]">Sign in</h1>
      <p className="mt-1.5 text-[13px] text-muted-foreground">
        Welcome back. Enter your details to continue.
      </p>

      <div className="mt-8">
        {unmet.length > 0 ? (
          <NotConfigured
            statuses={unmet}
            heading="Sign-in is unavailable"
            intro="This instance cannot authenticate anyone until the following is configured."
          />
        ) : (
          <SignInForm next={next} googleOAuth={googleOAuth} />
        )}
      </div>

      <p className="mt-8 text-[13px] text-muted-foreground">
        No account yet?{" "}
        <Link href="/sign-up" className="font-medium text-brand hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
