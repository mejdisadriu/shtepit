"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Input, Textarea } from "@/components/ui/input";

const REASONS = [
  { value: "duplicate", label: "Duplicate listing" },
  { value: "wrong_price", label: "Wrong price" },
  { value: "wrong_location", label: "Wrong location" },
  { value: "misleading", label: "Misleading information" },
  { value: "spam", label: "Spam" },
  { value: "other", label: "Other" },
] as const;

export function ListingReportForm({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant="link" className="text-[13px]" onClick={() => setOpen(true)}>
        Report this listing
      </Button>
    );
  }

  return (
    <form
      className="mt-2 w-full max-w-md space-y-3 rounded-lg border border-border bg-muted/30 p-4 text-left"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setStatus("idle");
        const fd = new FormData(e.currentTarget);
        try {
          const res = await fetch("/api/marketplace/listings/report", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              propertyId,
              reason: fd.get("reason"),
              details: fd.get("details"),
              email: fd.get("email"),
              website: fd.get("website"),
            }),
          });
          if (!res.ok) throw new Error("failed");
          setStatus("ok");
        } catch {
          setStatus("error");
        } finally {
          setPending(false);
        }
      }}
    >
      <p className="text-[13px] font-semibold text-foreground">Report listing</p>
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <label className="block text-[13px]">
        <span className="font-medium">Reason</span>
        <select
          name="reason"
          required
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
        >
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[13px]">
        <span className="font-medium">Details (optional)</span>
        <Textarea name="details" rows={3} maxLength={2000} className="mt-1" />
      </label>
      <label className="block text-[13px]">
        <span className="font-medium">Your email (optional)</span>
        <Input name="email" type="email" autoComplete="email" className="mt-1" />
      </label>
      {status === "ok" ? (
        <Alert tone="success">Thanks — our team will review this report.</Alert>
      ) : null}
      {status === "error" ? (
        <Alert tone="danger">Could not submit the report. Try again later.</Alert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={pending} disabled={status === "ok"}>
          Submit report
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}