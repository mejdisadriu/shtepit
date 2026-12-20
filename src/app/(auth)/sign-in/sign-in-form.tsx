"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthEmailDivider } from "@/components/auth/auth-email-divider";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { authClient } from "@/lib/auth/client";
import {
  isEmailVerificationRequired,
  signInFailureMessage,
} from "@/lib/auth/sign-in-error-message";
import { getPostLoginRedirectAction } from "./actions";
import { signInSchema, toFieldErrors } from "@/lib/validation/auth";

export function SignInForm({
  next,
  googleOAuth,
  passwordResetSuccess,
}: {
  next?: string;
  googleOAuth?: boolean;
  passwordResetSuccess?: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setNeedsVerification(false);
    setResendNote(null);

    const form = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
    });

    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    const { error } = await authClient.signIn.email({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (error) {
      console.error("[nexa/auth] signIn.email client error", error);
      setFormError(signInFailureMessage(error));
      if (isEmailVerificationRequired(error)) {
        setNeedsVerification(true);
        setVerificationEmail(parsed.data.email);
      }
      return;
    }

    const destination = await getPostLoginRedirectAction(next);
    router.push(destination);
    router.refresh();
  }

  async function resendVerification() {
    if (!verificationEmail) return;
    setResending(true);
    setResendNote(null);
    const { error } = await authClient.sendVerificationEmail({
      email: verificationEmail,
      callbackURL: "/continue",
    });
    setResending(false);
    if (error) {
      setResendNote("Could not send email. Wait a minute and try again.");
      return;
    }
    setResendNote("Verification email sent. Open the link on this device, then sign in again.");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {passwordResetSuccess ? (
        <Alert tone="success" title="Password updated">
          Sign in with your new password.
        </Alert>
      ) : null}

      {googleOAuth ? (
        <>
          <GoogleSignInButton
            callbackURL={
              next && next.startsWith("/") && next !== "/" && next !== "/agency"
                ? `/continue?next=${encodeURIComponent(next)}`
                : "/continue"
            }
            label="Sign in with Google"
          />
          <AuthEmailDivider />
        </>
      ) : null}

      {formError ? <Alert tone="danger">{formError}</Alert> : null}

      {needsVerification ? (
        <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <p className="text-[13px] font-medium text-foreground">Email not confirmed</p>
          <p className="text-[13px] text-muted-foreground">
            We can send a new link to{" "}
            <span className="text-foreground">{verificationEmail}</span>.
          </p>
          {resendNote ? <Alert tone="info">{resendNote}</Alert> : null}
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            loading={resending}
            onClick={() => void resendVerification()}
          >
            Resend verification email
          </Button>
        </div>
      ) : null}

      <Field label="Email" error={fieldErrors.email} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={verificationEmail || undefined}
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="you@example.com"
            required
          />
        )}
      </Field>

      <Field
        label="Password"
        error={fieldErrors.password}
        required
        labelAction={
          <Link
            href="/forgot-password"
            className="text-[12px] font-medium text-brand hover:underline"
          >
            Forgot password?
          </Link>
        }
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="password"
            type="password"
            autoComplete="current-password"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.password)}
            required
          />
        )}
      </Field>

      <Button type="submit" loading={submitting} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
