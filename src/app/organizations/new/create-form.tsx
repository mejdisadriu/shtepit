"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { slugify } from "@/lib/utils";
import { createOrganizationSchema, toFieldErrors } from "@/lib/validation/auth";

export function CreateOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const effectiveSlug = slugTouched ? slug : slugify(name);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = createOrganizationSchema.safeParse({
      name,
      slug: effectiveSlug,
    });

    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    const { error } = await authClient.organization.create({
      name: parsed.data.name,
      slug: parsed.data.slug,
    });
    setSubmitting(false);

    if (error) {
      setFormError(
        error.status === 409 || error.status === 400
          ? "That URL identifier is already taken. Try another."
          : "The organization could not be created. Please try again.",
      );
      return;
    }

    router.push(`/${parsed.data.slug}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}

      <Field label="Organization name" error={fieldErrors.name} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.name)}
            placeholder="Meridian Estates"
            maxLength={80}
            required
          />
        )}
      </Field>

      <Field
        label="URL identifier"
        hint={`Your workspace will live at /${effectiveSlug || "your-agency"}`}
        error={fieldErrors.slug}
        required
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            value={effectiveSlug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(slugify(event.target.value));
            }}
            aria-describedby={describedBy}
            aria-invalid={Boolean(fieldErrors.slug)}
            className="font-mono"
            placeholder="meridian-estates"
            maxLength={48}
            required
          />
        )}
      </Field>

      <Button type="submit" loading={submitting} className="w-full">
        Create organization
      </Button>
    </form>
  );
}
