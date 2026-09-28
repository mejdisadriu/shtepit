"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

const SUBJECTS = [
  { id: "property", label: "Review property" },
  { id: "agency", label: "Review agency" },
  { id: "agent", label: "Review agent" },
] as const;

export function ReviewExperienceForm({ token }: { token: string }) {
  const [subjectType, setSubjectType] =
    useState<(typeof SUBJECTS)[number]["id"]>("property");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((subject) => (
          <button
            key={subject.id}
            type="button"
            className={`rounded-full border px-3 py-1.5 text-[12px] font-medium ${
              subjectType === subject.id
                ? "border-brand bg-brand-subtle text-brand"
                : "border-border text-muted-foreground"
            }`}
            onClick={() => setSubjectType(subject.id)}
          >
            {subject.label}
          </button>
        ))}
      </div>

      <div>
        <p className="text-[13px] font-medium text-foreground">Overall rating</p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={`size-9 rounded-md border text-[13px] font-semibold ${
                rating >= value ? "border-brand bg-brand-subtle text-brand" : "border-border"
              }`}
              onClick={() => setRating(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <Textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={4}
        placeholder="Share your experience (optional)"
        className="text-[13px]"
      />

      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      {message ? <p className="text-[13px] text-muted-foreground">{message}</p> : null}

      <Button
        type="button"
        className="w-full"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = await fetch("/api/marketplace/reviews/submit", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                token,
                subjectType,
                overallRating: rating,
                categoryRatings: { overall: rating },
                body: body.trim() || undefined,
              }),
            });
            const data = (await res.json()) as { error?: string };
            if (!res.ok) {
              setError(data.error ?? "Could not submit review.");
              return;
            }
            setMessage("Thank you — your verified review was published.");
          } catch {
            setError("Could not submit review.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : "Submit verified review"}
      </Button>
    </div>
  );
}
