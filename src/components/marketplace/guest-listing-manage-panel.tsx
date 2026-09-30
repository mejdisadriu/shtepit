"use client";

import Link from "next/link";
import { useActionState } from "react";

import { revokeGuestPropertyListingAction } from "@/app/(marketplace)/marketplace/actions";
import { initialGuestListingManageActionState } from "@/app/(marketplace)/marketplace/action-state";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";

export function GuestListingManagePanel({
  token,
  title,
  listingUrl,
}: {
  token: string;
  title: string;
  listingUrl: string;
}) {
  const [state, action, pending] = useActionState(
    revokeGuestPropertyListingAction,
    initialGuestListingManageActionState,
  );

  if (state.status === "success") {
    return <Alert tone="success">{state.message}</Alert>;
  }

  return (
    <div className="space-y-4">
      {state.status === "error" && state.message ? (
        <Alert tone="danger">{state.message}</Alert>
      ) : null}

      <p className="text-[14px] text-muted-foreground">
        <span className="font-medium text-foreground">{title}</span> is published on the marketplace.
      </p>

      <p>
        <Link href={listingUrl} className="font-medium text-brand hover:underline">
          View listing
        </Link>
      </p>

      <form action={action} className="space-y-3 border-t border-border pt-4">
        <input type="hidden" name="token" value={token} />
        <p className="text-[13px] text-muted-foreground">
          Remove this listing from the public marketplace. This cannot be undone from this link.
        </p>
        <Button type="submit" variant="danger" loading={pending}>
          Remove listing
        </Button>
      </form>
    </div>
  );
}
