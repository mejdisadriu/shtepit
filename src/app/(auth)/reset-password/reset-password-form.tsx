"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

import { AuthPageHeader } from "@/components/auth/auth-page-header";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { passwordSchema, toFieldErrors } from "@/lib/validation/auth";
import { z } from "zod";

const resetSchema = z
  .object({
    password: passwordSchema,
    confirm: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const errorParam = searchParams.get("error");

  const invalidLink = useMemo(
    () => !token || errorParam === "INVALID_TOKEN",
    [token, errorParam],
  );

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    setFormError(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const parsed = resetSchema.safeParse({
      password: form.get("password"),
      confirm: form.get("confirm"),
    });

    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    const { error } = await authClient.resetPassword({
      newPassword: parsed.data.password,
      token,
    });
    setSubmitting(false);

    if (error) {
      console.error("[nexa/auth] resetPassword error", error);
      setFormError(
        "This reset link is invalid or expired. Request a new one from Forgot password.",
      );
      return;
    }

    router.push("/sign-in?reset=1");
    router.refresh();
  }

  if (invalidLink) {
    return (
      <div className="space-y-6">
        <AuthPageHeader
          title="Link expired"
          description="This password reset link is invalid or has expired."
        />
        <Button asChild className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
        <p className="text-center text-[13px] text-muted-foreground">
          <Link href="/sign-in" className="font-medium text-brand hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthPageHeader
        title="Choose a new password"
        description="Use at least 12 characters. After saving, sign in with your new password."
      />

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError ? <Alert tone="danger">{formError}</Alert> : null}

        <Field
          label="New password"
          hint="At least 12 characters."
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

        <Field label="Confirm password" error={fieldErrors.confirm} required>
          {({ id, describedBy }) => (
            <Input
              id={id}
              name="confirm"
              type="password"
              autoComplete="new-password"
              aria-describedby={describedBy}
              aria-invalid={Boolean(fieldErrors.confirm)}
              required
            />
          )}
        </Field>

        <Button type="submit" loading={submitting} className="w-full">
          Save password
        </Button>
      </form>
    </div>
  );
}
