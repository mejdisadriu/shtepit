"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { emailSchema, toFieldErrors } from "@/lib/validation/auth";
import { z } from "zod";

const forgotSchema = z.object({ email: emailSchema });

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const parsed = forgotSchema.safeParse({ email: form.get("email") });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    const { error } = await authClient.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (error) {
      console.error("[nexa/auth] requestPasswordReset error", error);
      setFormError("We could not send a reset email right now. Try again in a minute.");
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-6">
        <AuthPageHeader
          title="Check your email"
          description="If an account exists for that address, we sent a link to choose a new password. The link expires in one hour."
        />
        <Alert tone="info">
          Did not get it? Check spam, wait a few minutes, then try again with the same email.
        </Alert>
        <Link
          href="/sign-in"
          className="block text-center text-[13px] font-medium text-brand hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthPageHeader
        title="Forgot password?"
        description="Enter your email and we will send you a link to reset your password."
      />

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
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
              placeholder="you@example.com"
              required
            />
          )}
        </Field>

        <Button type="submit" loading={submitting} className="w-full">
          Send reset link
        </Button>
      </form>

      <p className="text-center text-[13px] text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
