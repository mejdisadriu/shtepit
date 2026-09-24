"use client";

import { useActionState } from "react";

import { submitMarketplaceInquiryAction } from "@/app/(marketplace)/marketplace/actions";
import { initialInquiryActionState } from "@/app/(marketplace)/marketplace/action-state";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";

export function MarketplaceInquiryForm({
  propertyId,
  variant = "default",
}: {
  propertyId: string;
  variant?: "default" | "marketplace" | "contactSidebar";
}) {
  const [state, action, pending] = useActionState(
    submitMarketplaceInquiryAction,
    initialInquiryActionState,
  );

  if (state.status === "success") {
    return (
      <Alert tone="success">{state.message ?? "Message sent."}</Alert>
    );
  }

  const shellClass =
    variant === "contactSidebar"
      ? "space-y-4 border-t border-border pt-5"
      : variant === "marketplace"
        ? "space-y-4 rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-subtle sm:p-6"
        : "space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4";

  return (
    <form action={action} className={shellClass}>
      {variant !== "contactSidebar" ? (
        <div>
          <p className="font-display text-lg font-semibold text-foreground">Send an inquiry</p>
          {variant === "marketplace" ? (
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Your message goes directly to the listing agency. They typically respond by email or phone within one
              business day. No spam — just a reply about this property.
            </p>
          ) : null}
        </div>
      ) : null}
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}

      <Field label="Name" error={state.fieldErrors?.name} required>
        {({ id, describedBy }) => (
          <Input id={id} name="name" required aria-describedby={describedBy} autoComplete="name" />
        )}
      </Field>

      <Field label="Email" error={state.fieldErrors?.email} required>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="email"
            type="email"
            required
            aria-describedby={describedBy}
            autoComplete="email"
          />
        )}
      </Field>

      <Field label="Phone" error={state.fieldErrors?.phone}>
        {({ id, describedBy }) => (
          <Input id={id} name="phone" type="tel" aria-describedby={describedBy} autoComplete="tel" />
        )}
      </Field>

      <Field label="Message" error={state.fieldErrors?.message}>
        {({ id, describedBy }) => (
          <Textarea id={id} name="message" rows={4} aria-describedby={describedBy} />
        )}
      </Field>

      <Button
        type="submit"
        loading={pending}
        className={`w-full ${variant === "contactSidebar" ? "bg-brand text-brand-foreground hover:bg-brand-hover" : ""}`}
      >
        Send message
      </Button>
    </form>
  );
}
