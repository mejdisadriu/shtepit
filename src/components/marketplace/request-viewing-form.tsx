"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export function RequestViewingForm({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        setBusy(true);
        const form = event.currentTarget;
        const data = new FormData(form);
        const date = String(data.get("date") ?? "");
        const time = String(data.get("time") ?? "10:00");
        const preferredStartsAt = new Date(`${date}T${time}:00`);
        try {
          const res = await fetch("/api/marketplace/viewings/request", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              propertyId,
              preferredStartsAt: preferredStartsAt.toISOString(),
              phone: data.get("phone"),
              message: data.get("message") || undefined,
            }),
          });
          const body = (await res.json()) as { error?: string };
          if (!res.ok) {
            if (res.status === 401) {
              router.push(`/sign-in?next=/marketplace/${propertyId}`);
              return;
            }
            setError(body.error ?? "Could not send request.");
            return;
          }
          setSuccess(true);
        } catch {
          setError("Could not send request.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-[13px] font-semibold text-foreground">Request a viewing</p>
      {success ? (
        <p className="text-[13px] text-muted-foreground">
          Request sent. The agency will confirm your visit by email or phone.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Input name="date" type="date" required disabled={busy} className="text-[13px]" />
            <Input name="time" type="time" required disabled={busy} className="text-[13px]" />
          </div>
          <Input
            name="phone"
            type="tel"
            required
            placeholder="Phone number"
            disabled={busy}
            className="text-[13px]"
          />
          <Textarea
            name="message"
            rows={2}
            placeholder="Optional message"
            disabled={busy}
            className="min-h-[3rem] resize-none text-[13px]"
          />
          {error ? <p className="text-[12px] text-danger">{error}</p> : null}
          <Button type="submit" variant="secondary" size="lg" className="min-h-[3.35rem] w-full text-[15px] font-semibold" disabled={busy}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Calendar className="size-4" aria-hidden />
            )}
            Request viewing
          </Button>
        </>
      )}
    </form>
  );
}
