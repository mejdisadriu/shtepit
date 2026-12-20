"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { closePropertyListingAction } from "@/app/(app)/[orgSlug]/properties/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { PropertyStatus, TransactionType } from "@/lib/properties/domain";

const CLOSED_STATUSES: PropertyStatus[] = ["sold", "rented", "archived"];

export function PropertyListingRowActions({
  orgSlug,
  propertyId,
  status,
  transactionType,
  canManage,
}: {
  orgSlug: string;
  propertyId: string;
  status: PropertyStatus;
  transactionType: TransactionType;
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [closeOpen, setCloseOpen] = useState(false);
  const [partyName, setPartyName] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!canManage) return null;

  const detailHref = `/${orgSlug}/properties/${propertyId}`;
  const canClose = !CLOSED_STATUSES.includes(status);
  const closeLabel =
    transactionType === "rent" ? "Me qira" : "E shitur";
  const dialogTitle =
    transactionType === "rent" ? "Shëno si të marrë me qira" : "Shëno si të shitur";
  const partyLabel =
    transactionType === "rent" ? "Kujt u dha me qira?" : "Kujt u shit?";
  const partyPlaceholder =
    transactionType === "rent" ? "Emri i qiramarrësit" : "Emri i blerësit";

  function submitClose() {
    setError(null);
    const fd = new FormData();
    fd.set("orgSlug", orgSlug);
    fd.set("propertyId", propertyId);
    fd.set("partyName", partyName);
    startTransition(async () => {
      const result = await closePropertyListingAction(fd);
      if (result.status === "success") {
        setCloseOpen(false);
        setPartyName("");
        router.refresh();
      } else {
        setError(result.message ?? "Gabim.");
      }
    });
  }

  return (
    <>
      <div className="agency-property-card__actions">
        <Link
          href={detailHref}
          className="agency-property-card__action-btn agency-property-card__action-btn--edit"
        >
          Ndrysho
        </Link>
        {canClose ? (
          <button
            type="button"
            className="agency-property-card__action-btn agency-property-card__action-btn--close"
            disabled={pending}
            onClick={() => {
              setError(null);
              setCloseOpen(true);
            }}
          >
            {closeLabel}
          </button>
        ) : null}
      </div>

      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent className="max-w-sm">
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription className="text-[13px]">
            Ruaj emrin për historinë e ndryshimeve të kësaj shpalljeje.
          </DialogDescription>
          <div className="flex flex-col gap-2 pt-1">
            <label htmlFor={`party-${propertyId}`} className="text-[13px] font-medium">
              {partyLabel}
            </label>
            <Input
              id={`party-${propertyId}`}
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder={partyPlaceholder}
              autoComplete="name"
              disabled={pending}
            />
            {error ? <p className="text-[12px] text-destructive">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => setCloseOpen(false)}
              >
                Anulo
              </Button>
              <Button type="button" size="sm" disabled={pending} onClick={submitClose}>
                Ruaj
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
