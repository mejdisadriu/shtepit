"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthEmailDivider } from "@/components/auth/auth-email-divider";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { authClient } from "@/lib/auth/client";
import {
  isExistingAccountSignUpError,
  signUpFailureMessage,
} from "@/lib/auth/sign-up-error-message";
import { checkEmailAvailableForSignUp, registerAccountKindAction } from "@/app/(auth)/sign-up/actions";
import { signUpSchema, toFieldErrors } from "@/lib/validation/auth";

export function SignUpForm({
  emailDeliveryConfigured,
  googleOAuth,
  signupIntent = "private",
  defaultEmail = "",
}: {
  emailDeliveryConfigured: boolean;
  googleOAuth?: boolean;
  signupIntent?: "private" | "agency";
  defaultEmail?: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [existingAccount, setExistingAccount] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState<string | null>(null);

  useEffect(() => {
    if (!sentTo || emailDeliveryConfigured) return;

    let cancelled = false;

    async function loadDevLink() {
      const email = sentTo;
      if (!email) return;
      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        const res = await fetch(
          `/api/dev/auth/outbox?email=${encodeURIComponent(email)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as { url?: string | null };
          if (data.url) {
            setDevLink(data.url);
            return;
          }
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    }

    void loadDevLink();
    return () => {
      cancelled = true;
    };
  }, [emailDeliveryConfigured, sentTo]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setExistingAccount(false);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    });

    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);

    const availability = await checkEmailAvailableForSignUp(parsed.data.email);
    if (!availability.ok) {
      setSubmitting(false);
      setExistingAccount(true);
      setFormError(availability.message);
      return;
    }

    const { error } = await authClient.signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      callbackURL: signupIntent === "agency" ? "/organizations/new" : "/account",
    });
    setSubmitting(false);

    if (error) {
      console.error("[nexa/auth] signUp.email client error", error);
      const existing = isExistingAccountSignUpError(error);
      setExistingAccount(existing);
      setFormError(signUpFailureMessage(error));
      return;
    }

    await registerAccountKindAction(
      parsed.data.email,
      signupIntent === "agency" ? "agency" : "private",
    );

    setSentTo(parsed.data.email);
  }

  async function resendVerification() {
    if (!sentTo) return;
    setResending(true);
    setResendNote(null);
    const { error } = await authClient.sendVerificationEmail({
      email: sentTo,
      callbackURL: "/",
    });
    setResending(false);
    if (error) {
      setResendNote("Could not resend right now. Wait a minute and try again.");
      return;
    }
    setResendNote("We sent a fresh link. Check your inbox and spam.");
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <MailCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <div className="space-y-1">
            <p className="text-[13px] font-semibold text-foreground">
              Confirm your email
            </p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              We sent a confirmation link to{" "}
              <span className="font-medium text-foreground">{sentTo}</span>. Open it on this
              device, then{" "}
              {signupIntent === "agency"
                ? "continue to set up your agency workspace."
                : "sign in to save favorites and alerts."}
            </p>
          </div>
        </div>

        {resendNote ? <Alert tone="info">{resendNote}</Alert> : null}

        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            loading={resending}
            className="w-full"
            onClick={() => void resendVerification()}
          >
            Resend confirmation email
          </Button>
          <Link
            href={signupIntent === "agency" ? "/sign-in?next=%2Fagency" : "/sign-in"}
            className="block text-center text-[13px] font-medium text-brand hover:underline"
          >
            Already confirmed? Sign in
          </Link>
        </div>

        {!emailDeliveryConfigured ? (
          <Alert tone="warning" title="Email delivery is not configured">
            No message was actually sent.{" "}
            {devLink ? (
              <>
                Use this verification link (also logged on the server):
                <a
                  href={devLink}
                  className="mt-2 block break-all font-medium text-brand hover:underline"
                >
                  {devLink}
                </a>
              </>
            ) : (
              <>
                The link is written to the server console, or run{" "}
                <code className="text-[12px]">pnpm dev:auth-link {sentTo}</code> to mint a
                fresh one.
              </>
            )}
          </Alert>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {googleOAuth ? (
        <>
          <GoogleSignInButton
            label="Sign up with Google"
            callbackURL={signupIntent === "agency" ? "/organizations/new" : "/account"}
          />
          <AuthEmailDivider />
        </>
      ) : null}

      {formError ? <Alert tone="danger">{formError}</Alert> : null}

      {existingAccount ? (
        <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <p className="text-[13px] font-medium text-foreground">Account already exists</p>
          <p className="text-[13px] text-muted-foreground">
            One email can only have one account. Sign in, or reset your password. If you
            never confirmed your email, sign in and tap “Resend verification email”.
          </p>
          <Button asChild className="w-full">
            <Link href="/sign-in">Go to sign in</Link>
          </Button>
          <Link
            href="/forgot-password"
            className="text-center text-[13px] font-medium text-brand hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      ) : null}

      {!emailDeliveryConfigured ? (
        <Alert tone="warning" title="Email delivery is not configured">
          Accounts can be created, but the verification link will be written to
          the server console rather than sent.
        </Alert>
      ) : null}

      <Field label="Full name" error={fieldErrors.name} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="name"
            autoComplete="name"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.name)}
            placeholder="Alex Moreau"
            required
          />
        )}
      </Field>

      <Field label="Email" error={fieldErrors.email} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="you@example.com"
            required
            defaultValue={defaultEmail}
          />
        )}
      </Field>

      <Field
        label="Password"
        hint="At least 6 characters."
        error={fieldErrors.password}
        required
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.password)}
            required
          />
        )}
      </Field>

      <Field label="Confirm password" error={fieldErrors.confirmPassword} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            required
          />
        )}
      </Field>

      <Button type="submit" loading={submitting} className="w-full">
        Create account
      </Button>
    </form>
  );
}
