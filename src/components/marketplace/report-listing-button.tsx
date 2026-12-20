"use client";

import { useState } from "react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "fake", label: "Fake listing" },
  { value: "incorrect_price", label: "Incorrect price" },
  { value: "duplicate", label: "Duplicate" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "fraud", label: "Fraud" },
  { value: "other", label: "Other" },
] as const;

export function ReportListingButton({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["value"]>("fake");
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");

  async function submit() {
    setPending(true);
    try {
      const res = await fetch("/api/marketplace/report-listing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ propertyId, category, details, reporterEmail: email || undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      toast.success("Report submitted. Our team will review it.");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="text-sm text-muted-foreground underline underline-offset-2"
        onClick={() => setOpen(true)}
      >
        Report listing
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-md rounded-lg bg-background p-4 shadow-lg"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="text-lg font-semibold">Report this listing</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Reports are reviewed by Shtëpit moderators.
            </p>
            <label className="mt-3 block text-sm">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
                className="mt-1 w-full rounded border px-2 py-1"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-2 block text-sm">
              Details
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="mt-1 w-full rounded border px-2 py-1"
                rows={3}
              />
            </label>
            <label className="mt-2 block text-sm">
              Email (optional)
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border px-2 py-1"
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                className="rounded bg-primary px-3 py-1 text-sm text-primary-foreground"
                onClick={() => void submit()}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}