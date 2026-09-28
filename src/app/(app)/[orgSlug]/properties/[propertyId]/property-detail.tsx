"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { PublishReadinessPanel } from "@/components/agency/publish-readiness-panel";
import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { createOwnerPortalLinkAction } from "@/app/(app)/[orgSlug]/agency/actions";
import {
  archivePropertyAction,
  assignListingAgentAction,
  deletePropertyAction,
  removePropertyMediaAction,
  setMarketplaceVisibleAction,
  setPropertyMarketplaceWhatsappAction,
  setPropertyStatusAction,
  uploadPropertyDocumentAction,
  uploadPropertyImageAction,
} from "@/app/(app)/[orgSlug]/properties/actions";
import { PropertyStatusBadge } from "@/components/properties/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MatchList } from "@/components/matching/match-card";
import { ViewingsSection } from "@/components/viewings/viewings-section";
import { PriceInsightPanelStatic } from "@/components/market-intelligence/price-insight-panel";
import type { PriceInsightResult } from "@/lib/market-intelligence/domain";
import type { MatchListItem } from "@/lib/matching/match-list-item";
import type { ViewingListItem } from "@/lib/viewings/queries";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  formatAddress,
  formatPropertyPrice,
  PROPERTY_ACTIVITY_LABELS,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABELS,
  TRANSACTION_LABELS,
  type PropertyStatus,
} from "@/lib/properties/domain";
import { formatDateTime } from "@/lib/utils";
import { Handshake } from "lucide-react";

type MediaItem = {
  id: string;
  url: string;
  caption: string | null;
  isCover: boolean;
};

type DocItem = {
  id: string;
  label: string;
  url: string;
  filename: string | null;
};

type ActivityItem = {
  id: string;
  type: string;
  summary: string;
  detail: string | null;
  occurredAt: Date;
};

export function PropertyDetailView({
  orgSlug,
  property,
  media,
  documents,
  activities,
  storageReady,
  storageNotConfiguredPanel,
  canEdit,
  canDelete,
  clientMatches,
  orgMarketplaceEnabled,
  viewings,
  viewingMembers,
  canScheduleViewing,
  canAssignViewingAgent,
  canDeleteViewing,
  canUpdateAnyViewing,
  canUpdateOwnViewing,
  currentUserId,
  clientsForViewing,
  priceInsight,
  listingAgentMembers,
  canAssignListingAgent,
}: {
  orgSlug: string;
  property: {
    id: string;
    title: string;
    status: string;
    transactionType: string;
    price: string | null;
    currency: string;
    addressLine1: string | null;
    city: string | null;
    neighborhood: string | null;
    propertyType: string | null;
    description: string | null;
    bedrooms: number | null;
    bathrooms: string | null;
    sizeSqm: string | null;
    marketplaceVisible: boolean;
    marketplaceWhatsappPhone: string | null;
    listingAgentId: string | null;
    listingAgentName: string | null;
    createdByName: string | null;
  };
  media: MediaItem[];
  documents: DocItem[];
  activities: ActivityItem[];
  storageReady: boolean;
  storageNotConfiguredPanel: ReactNode;
  canEdit: boolean;
  canDelete: boolean;
  clientMatches: MatchListItem[];
  orgMarketplaceEnabled: boolean;
  viewings: ViewingListItem[];
  viewingMembers: { userId: string; name: string }[];
  canScheduleViewing: boolean;
  canAssignViewingAgent: boolean;
  canDeleteViewing: boolean;
  canUpdateAnyViewing: boolean;
  canUpdateOwnViewing: boolean;
  currentUserId: string;
  clientsForViewing: { id: string; name: string }[];
  priceInsight: PriceInsightResult | null;
  listingAgentMembers: { userId: string; name: string }[];
  canAssignListingAgent: boolean;
}) {
  const router = useRouter();
  const { app: t } = useAppLocale();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const status = property.status as PropertyStatus;

  return (
    <div className="space-y-8">
      <AgencyIosBackBar href={`/${orgSlug}/properties`} label={t.nav.items.properties} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">{property.title}</h1>
            <PropertyStatusBadge status={status} />
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {TRANSACTION_LABELS[property.transactionType as keyof typeof TRANSACTION_LABELS]} ·{" "}
            {formatPropertyPrice(property.price, property.currency) ?? "Price on request"} ·{" "}
            {formatAddress(property) || "Address not set"}
          </p>
          <p className="text-[12px] text-muted-foreground">
            Created by {property.createdByName ?? "Unknown"} · Listing agent{" "}
            {property.listingAgentName ?? "Unassigned"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <>
              <select
                className="h-9 rounded-md border border-border bg-background px-2 text-[13px]"
                defaultValue={status}
                onChange={(e) => {
                  const fd = new FormData();
                  fd.set("orgSlug", orgSlug);
                  fd.set("propertyId", property.id);
                  fd.set("status", e.target.value);
                  startTransition(async () => {
                    const r = await setPropertyStatusAction(fd);
                    if (r.status === "success") {
                      toast.success(r.message);
                      router.refresh();
                    } else toast.error(r.message);
                  });
                }}
              >
                {PROPERTY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROPERTY_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => {
                  const fd = new FormData();
                  fd.set("orgSlug", orgSlug);
                  fd.set("propertyId", property.id);
                  startTransition(async () => {
                    const r = await archivePropertyAction(fd);
                    if (r.status === "success") toast.success(r.message);
                    else toast.error(r.message);
                  });
                }}
              >
                Archive
              </Button>
              <label className="flex h-9 items-center gap-2 rounded-md border border-border px-3 text-[13px]">
                <input
                  type="checkbox"
                  defaultChecked={property.marketplaceVisible}
                  disabled={pending}
                  onChange={(e) => {
                    const fd = new FormData();
                    fd.set("orgSlug", orgSlug);
                    fd.set("propertyId", property.id);
                    fd.set("visible", e.target.checked ? "true" : "false");
                    startTransition(async () => {
                      const r = await setMarketplaceVisibleAction(fd);
                      if (r.status === "success") {
                        toast.success(r.message);
                        router.refresh();
                      } else toast.error(r.message);
                    });
                  }}
                />
                Marketplace visible
              </label>
            </>
          ) : null}
          {canDelete ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {!orgMarketplaceEnabled ? (
        <Alert tone="info">
          This agency has not enabled the public marketplace. The checkbox below only applies after
          an owner or admin turns on{" "}
          <Link href={`/${orgSlug}/settings/marketplace`} className="font-medium text-brand hover:underline">
            Publish on public marketplace
          </Link>
          . Saved-search alerts require that setting too.
        </Alert>
      ) : null}

      <PublishReadinessPanel
        title={property.title}
        status={property.status}
        price={property.price}
        city={property.city}
        description={property.description}
        mediaCount={media.length}
        orgMarketplaceEnabled={orgMarketplaceEnabled}
        marketplaceVisible={property.marketplaceVisible}
        listingAgentId={property.listingAgentId}
      />

      {canEdit ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Owner portal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[13px] text-muted-foreground">
              Share read-only stats with the property owner (viewings, inquiries, activity).
            </p>
            <Button
              className="mt-3"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => {
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("propertyId", property.id);
                startTransition(async () => {
                  const r = await createOwnerPortalLinkAction(fd);
                  if (r.status === "success" && r.url) {
                    toast.success(r.message);
                    void navigator.clipboard.writeText(r.url);
                    toast.message("Link copied to clipboard");
                  } else if (r.status === "error") toast.error(r.message);
                });
              }}
            >
              Create owner link
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {canAssignListingAgent ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Listing agent</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="min-w-[12rem] flex-1">
              <Label htmlFor="listingAgentId">Who owns this listing</Label>
              <select
                id="listingAgentId"
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-[13px]"
                defaultValue={property.listingAgentId ?? ""}
                disabled={pending}
                onChange={(e) => {
                  const fd = new FormData();
                  fd.set("orgSlug", orgSlug);
                  fd.set("propertyId", property.id);
                  fd.set("listingAgentId", e.target.value);
                  startTransition(async () => {
                    const r = await assignListingAgentAction(fd);
                    if (r.status === "success") {
                      toast.success(r.message);
                      router.refresh();
                    } else toast.error(r.message);
                  });
                }}
              >
                <option value="">Unassigned</option>
                {listingAgentMembers.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Marketplace inquiries route here when lead routing uses the listing agent.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {canEdit && orgMarketplaceEnabled ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Public marketplace contact</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="flex max-w-md flex-col gap-3 sm:flex-row sm:items-end"
              action={async (fd) => {
                fd.set("orgSlug", orgSlug);
                fd.set("propertyId", property.id);
                const r = await setPropertyMarketplaceWhatsappAction(fd);
                if (r.status === "success") {
                  toast.success(r.message);
                  router.refresh();
                } else if (r.fieldErrors?.marketplaceWhatsappPhone) {
                  toast.error(r.fieldErrors.marketplaceWhatsappPhone);
                } else toast.error(r.message ?? "Could not save.");
              }}
            >
              <Field
                label="WhatsApp for this listing"
                hint="Buyers see a WhatsApp button only when this is set."
                className="flex-1"
              >
                {({ id }) => (
                  <Input
                    id={id}
                    name="marketplaceWhatsappPhone"
                    defaultValue={property.marketplaceWhatsappPhone ?? ""}
                    inputMode="tel"
                    placeholder="+38344123456"
                  />
                )}
              </Field>
              <Button type="submit" size="sm" variant="secondary">
                Save WhatsApp
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {priceInsight ? (
        <PriceInsightPanelStatic insight={priceInsight} />
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Gallery</h2>
        {media.length === 0 ? (
          <EmptyState title="No photos yet" description="Upload images once object storage is ready." />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {media.map((m) => (
              <div key={m.id} className="group relative overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.caption ?? ""} className="aspect-[4/3] w-full object-cover" />
                {canEdit ? (
                  <form
                    className="absolute top-2 right-2 opacity-0 transition group-hover:opacity-100"
                    action={async (fd) => {
                      fd.set("orgSlug", orgSlug);
                      fd.set("propertyId", property.id);
                      fd.set("mediaId", m.id);
                      const r = await removePropertyMediaAction(fd);
                      if (r.status === "success") toast.success(r.message);
                      else toast.error(r.message);
                    }}
                  >
                    <Button type="submit" size="sm" variant="danger">
                      Remove
                    </Button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
        )}
        {canEdit && storageReady ? (
          <form
            className="flex flex-wrap items-end gap-3"
            action={async (fd) => {
              fd.set("orgSlug", orgSlug);
              fd.set("propertyId", property.id);
              const r = await uploadPropertyImageAction(fd);
              if (r.status === "success") toast.success(r.message);
              else toast.error(r.message);
            }}
          >
            <div>
              <Label htmlFor="file">Upload photo</Label>
              <input id="file" name="file" type="file" accept="image/*" required className="text-[13px]" />
            </div>
            <Button type="submit" size="sm">
              Upload
            </Button>
          </form>
        ) : canEdit ? (
          storageNotConfiguredPanel
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] text-muted-foreground">
            <p>
              {property.bedrooms ?? "—"} bed · {property.bathrooms ?? "—"} bath ·{" "}
              {property.sizeSqm ? `${property.sizeSqm} m²` : "—"}
            </p>
            <p className="whitespace-pre-wrap text-foreground">
              {property.description?.trim() || "No description yet."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {documents.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No documents uploaded.</p>
            ) : (
              <ul className="space-y-2 text-[13px]">
                {documents.map((d) => (
                  <li key={d.id}>
                    <Link href={d.url} className="text-brand hover:underline" target="_blank">
                      {d.label}
                    </Link>
                    {d.filename ? (
                      <span className="text-muted-foreground"> · {d.filename}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {canEdit && storageReady ? (
              <form
                className="space-y-2 border-t border-border pt-3"
                action={async (fd) => {
                  fd.set("orgSlug", orgSlug);
                  fd.set("propertyId", property.id);
                  const r = await uploadPropertyDocumentAction(fd);
                  if (r.status === "success") toast.success(r.message);
                  else toast.error(r.message);
                }}
              >
                <InputLabel name="label" />
                <input name="file" type="file" required className="text-[13px]" />
                <Button type="submit" size="sm">
                  Upload document
                </Button>
              </form>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Activity</h2>
        <ul className="space-y-2">
          {activities.map((a) => (
            <li key={a.id} className="rounded-md border border-border px-3 py-2 text-[13px]">
              <p className="font-medium">{a.summary}</p>
              <p className="text-[11px] text-muted-foreground">
                {PROPERTY_ACTIVITY_LABELS[a.type as keyof typeof PROPERTY_ACTIVITY_LABELS] ?? a.type} ·{" "}
                {formatDateTime(a.occurredAt)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Matching clients</h2>
        <MatchList
          orgSlug={orgSlug}
          items={clientMatches}
          focus="client"
          emptyTitle="No matching clients"
          emptyDescription="Adjust the listing or client requirements to generate pairings."
        />
      </section>

      <ViewingsSection
        orgSlug={orgSlug}
        viewings={viewings}
        canCreate={canScheduleViewing}
        canEdit={(v) =>
          canUpdateAnyViewing || (canUpdateOwnViewing && v.assignedAgentId === currentUserId)
        }
        canDelete={canDeleteViewing}
        scheduleDefaults={{
          propertyId: property.id,
          assignedAgentId: currentUserId,
        }}
        members={viewingMembers}
        canAssignOtherAgents={canAssignViewingAgent}
        scheduleClients={clientsForViewing}
      />

      <EmptyState
        icon={Handshake}
        title="Related deals — not built yet"
        description="Offers and transactions will appear here when the deals module ships."
      />

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {property.title}?</DialogTitle>
            <DialogDescription>
              This permanently removes the listing, its media, and its timeline. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("propertyId", property.id);
                startTransition(async () => {
                  const r = await deletePropertyAction(fd);
                  if (r.status === "success") {
                    toast.success(r.message);
                    router.push(`/${orgSlug}/properties`);
                  } else toast.error(r.message);
                });
              }}
            >
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InputLabel({ name }: { name: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>Label</Label>
      <input
        id={name}
        name={name}
        required
        className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
      />
    </div>
  );
}
