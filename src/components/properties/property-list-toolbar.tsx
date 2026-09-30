"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/misc";
import { propertyQueryString } from "@/lib/properties/list-params";
import { sortedKosovoCitiesForPicker } from "@/lib/geo/kosovo-cities";
import {
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_TYPES,
  TRANSACTION_LABELS,
} from "@/lib/properties/domain";
import type { PropertyListQuery } from "@/lib/validation/properties";

export function PropertyListToolbar({
  orgSlug,
  query,
  canCreate,
}: {
  orgSlug: string;
  query: PropertyListQuery;
  canCreate?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const push = useCallback(
    (patch: Partial<PropertyListQuery>) => {
      const next = { ...query, ...patch, page: patch.page ?? 1 };
      startTransition(() => {
        router.push(`/${orgSlug}/properties${propertyQueryString(next)}`);
      });
    },
    [orgSlug, query, router],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key.toLowerCase() === "n" && canCreate) {
        event.preventDefault();
        router.push(`/${orgSlug}/properties/new`);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canCreate, orgSlug, router]);

  const selectClass =
    "h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]";

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative max-w-md flex-1">
        <Input
          ref={searchRef}
          defaultValue={query.q}
          placeholder="Search title, address, city…"
          className="pr-14"
          onKeyDown={(e) => {
            if (e.key === "Enter") push({ q: e.currentTarget.value });
          }}
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
          <Kbd>/</Kbd>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className={selectClass}
          defaultValue={query.status ?? ""}
          onChange={(e) => push({ status: e.target.value ? (e.target.value as PropertyListQuery["status"]) : undefined })}
        >
          <option value="">All statuses</option>
          {PROPERTY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PROPERTY_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          defaultValue={query.transactionType ?? ""}
          onChange={(e) =>
            push({
              transactionType: e.target.value
                ? (e.target.value as PropertyListQuery["transactionType"])
                : undefined,
            })
          }
        >
          <option value="">Sale & rent</option>
          {TRANSACTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {TRANSACTION_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          defaultValue={query.propertyType ?? ""}
          onChange={(e) =>
            push({
              propertyType: e.target.value
                ? (e.target.value as PropertyListQuery["propertyType"])
                : undefined,
            })
          }
        >
          <option value="">All types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          defaultValue={query.city ?? ""}
          onChange={(e) =>
            push({
              city: e.target.value ? (e.target.value as PropertyListQuery["city"]) : undefined,
            })
          }
        >
          <option value="">All cities</option>
          {sortedKosovoCitiesForPicker().map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          defaultValue={query.sort}
          onChange={(e) => push({ sort: e.target.value as PropertyListQuery["sort"] })}
        >
          <option value="updated_at">Updated</option>
          <option value="price">Price</option>
          <option value="title">Title</option>
          <option value="created_at">Created</option>
        </select>
        {canCreate ? (
          <Button asChild variant="primary" size="sm">
            <Link href={`/${orgSlug}/properties/new`}>
              New property <Kbd className="ml-2">N</Kbd>
            </Link>
          </Button>
        ) : null}
        {pending ? <span className="text-[12px] text-muted-foreground">Updating…</span> : null}
      </div>
    </div>
  );
}
