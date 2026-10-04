"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/misc";
import { queryString } from "@/lib/crm/list-params";
import type { ClientListQuery } from "@/lib/validation/crm";

type ListToolbarProps = {
  orgSlug: string;
  basePath: "leads" | "clients";
  query: ClientListQuery;
  newHref?: string;
  canCreate?: boolean;
};

export function ListToolbar({
  orgSlug,
  basePath,
  query,
  newHref,
  canCreate,
}: ListToolbarProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const pushQuery = useCallback(
    (patch: Partial<ClientListQuery>) => {
      const next = { ...query, ...patch, page: patch.page ?? 1 };
      startTransition(() => {
        router.push(`/${orgSlug}/${basePath}${queryString(next)}`);
      });
    },
    [basePath, orgSlug, query, router],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key.toLowerCase() === "n" && canCreate && newHref) {
        event.preventDefault();
        router.push(newHref);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canCreate, newHref, router]);

  return (
    <div className="glass-toolbar-strip flex-col lg:flex-row lg:items-center lg:justify-between">
      <div className="relative flex-1 max-w-md">
        <Input
          ref={searchRef}
          defaultValue={query.q}
          placeholder="Search name, email, phone…"
          aria-label="Search clients"
          className="pr-16"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              pushQuery({ q: event.currentTarget.value });
            }
          }}
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
          <Kbd>/</Kbd>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          defaultValue={query.assigned}
          onChange={(e) => pushQuery({ assigned: e.target.value as ClientListQuery["assigned"] })}
          aria-label="Assignment filter"
        >
          <option value="any">All assignments</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
        </select>

        <select
          className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          defaultValue={query.sort}
          onChange={(e) =>
            pushQuery({ sort: e.target.value as ClientListQuery["sort"] })
          }
          aria-label="Sort by"
        >
          <option value="last_activity_at">Last activity</option>
          <option value="updated_at">Updated</option>
          <option value="created_at">Created</option>
          <option value="name">Name</option>
          <option value="stage">Stage</option>
        </select>

        {canCreate && newHref ? (
          <Button asChild variant="primary" size="sm">
            <Link href={newHref}>
              New client
              <span className="ml-2 hidden sm:inline">
                <Kbd>N</Kbd>
              </span>
            </Link>
          </Button>
        ) : null}

        {pending ? (
          <span className="text-[12px] text-muted-foreground">Updating…</span>
        ) : null}
      </div>
    </div>
  );
}
