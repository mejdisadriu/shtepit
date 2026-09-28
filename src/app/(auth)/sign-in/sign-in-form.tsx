"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthEmailDivider } from "@/components/auth/auth-email-divider";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { authClient } from "@/lib/auth/client";
import { signInSchema, toFieldErrors } from "@/lib/validation/auth";

export function SignInForm({
  next,
  googleOAuth,
}: {
  next?: string;
  googleOAuth?: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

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
      // Deliberately does not distinguish "no such account" from "wrong
      // password", which would let anyone enumerate registered addresses.
      setFormError(
        error.status === 403
          ? "Verify your email address before signing in."
          : "Those details did not match an account.",
      );
      return;
    }

    router.push(next && next.startsWith("/") ? next : "/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {googleOAuth ? (
        <>
          <GoogleSignInButton
            callbackURL={next && next.startsWith("/") ? next : "/"}
            label="Sign in with Google"
          />
          <AuthEmailDivider />
        </>
      ) : null}

      {formError ? <Alert tone="danger">{formError}</Alert> : null}

      <Field label="Email" error={fieldErrors.email} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="you@agency.com"
            required
          />
        )}
      </Field>

      <Field label="Password" error={fieldErrors.password} required>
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
