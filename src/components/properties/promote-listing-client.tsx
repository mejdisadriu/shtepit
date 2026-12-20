"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { startPromotionCheckoutAction } from "@/app/(app)/[orgSlug]/properties/promote-actions";

type Pkg = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  durationDays: number;
  tier: string;
};

export function PromoteListingClient({
  propertyId,
  orgSlug,
  packages,
  stripeConfigured,
  eligible,
}: {
  propertyId: string;
  orgSlug: string;
  packages: Pkg[];
  stripeConfigured: boolean;
  eligible: boolean;
}) {
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState(packages[0]?.id ?? "");

  if (!eligible) {
    return (
      <p className="rounded-md border px-3 py-2 text-sm">
        Only approved, active marketplace listings can be promoted. Publish and wait for moderator
        approval first.
      </p>
    );
  }

  if (!stripeConfigured) {
    return (
      <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
        Online promotion checkout is not configured yet (missing STRIPE_SECRET_KEY). Packages are
        listed for reference; payments cannot be started until billing is configured.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {packages.map((pkg) => (
        <label
          key={pkg.id}
          className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${selected === pkg.id ? "border-primary" : ""}`}
        >
          <input
            type="radio"
            name="package"
            checked={selected === pkg.id}
            onChange={() => setSelected(pkg.id)}
          />
          <div>
            <div className="font-medium">{pkg.name}</div>
            <p className="text-muted-foreground text-sm">{pkg.description}</p>
            <p className="mt-1 text-sm">
              €{(pkg.priceCents / 100).toFixed(2)} · {pkg.durationDays} days · {pkg.tier}
            </p>
          </div>
        </label>
      ))}
      <button
        type="button"
        disabled={pending || !selected}
        className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
        onClick={() =>
          start(async () => {
            const res = await startPromotionCheckoutAction(orgSlug, propertyId, selected);
            if (!res.ok) {
              toast.error(res.message ?? "Checkout failed");
              return;
            }
            if (res.checkoutUrl) window.location.href = res.checkoutUrl;
          })
        }
      >
        Continue to secure payment
      </button>
    </div>
  );
}