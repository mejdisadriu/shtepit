"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import {
  deleteAccountPropertyAction,
  markAccountPropertyClosedAction,
} from "@/app/(consumer-account)/account/actions";
import { cn } from "@/lib/utils";

export function AccountPropertyRowActions({
  propertyId,
  displayStatus,
  transactionType,
  listingUrl,
}: {
  propertyId: string;
  displayStatus: "draft" | "live" | "closed";
  transactionType: "sale" | "rent";
  listingUrl?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean }>) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) router.refresh();
    });
  }

  const closedLabel = transactionType === "rent" ? "Shëno si të marrë me qira" : "Shëno si të shitur";

  return (
    <div className="account-listing-actions">
      <Link
        href={`/account/properties/${propertyId}/edit`}
        className={cn("account-listing-action account-listing-action--primary")}
      >
        Ndrysho
      </Link>
      {listingUrl ? (
        <Link href={listingUrl} className="account-listing-action account-listing-action--live">
          Shiko live
        </Link>
      ) : null}
      {displayStatus !== "closed" ? (
        <button
          type="button"
          className="account-listing-action account-listing-action--muted"
          disabled={pending}
          onClick={() => run(() => markAccountPropertyClosedAction(propertyId))}
        >
          {closedLabel}
        </button>
      ) : null}
      <button
        type="button"
        className="account-listing-action account-listing-action--danger"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Të fshihet kjo listim përgjithmonë?")) return;
          run(() => deleteAccountPropertyAction(propertyId));
        }}
      >
        Fshi
      </button>
    </div>
  );
}
