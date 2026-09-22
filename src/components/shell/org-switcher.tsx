"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/lib/authz/roles";
import { cn, initials } from "@/lib/utils";
import type { ShellOrganization, ShellOrganizationOption } from "./types";

type OrgSwitcherProps = {
  organization: ShellOrganization;
  organizations: ShellOrganizationOption[];
  className?: string;
  /** Lets an enclosing mobile drawer close itself when navigation happens. */
  onNavigate?: () => void;
};

export function OrgSwitcher({
  organization,
  organizations,
  className,
  onNavigate,
}: OrgSwitcherProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function switchTo(slug: string) {
    if (slug === organization.slug) return;
    onNavigate?.();
    startTransition(() => router.push(`/${slug}`));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5 text-left transition-colors hover:bg-muted",
          isPending && "opacity-60",
          className,
        )}
        aria-label="Switch organization"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-brand text-[11px] font-bold text-brand-foreground">
          {initials(organization.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-foreground">
            {organization.name}
          </span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>

        {organizations.map((item) => (
          <DropdownMenuItem
            key={item.id}
            onSelect={() => switchTo(item.slug)}
            className="gap-2.5"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-muted text-[10px] font-bold text-muted-foreground">
              {initials(item.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-foreground">
                {item.name}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {ROLE_LABELS[item.role]}
              </span>
            </span>
            {item.slug === organization.slug ? (
              <Check className="size-4 shrink-0 text-brand" aria-hidden />
            ) : null}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/organizations/new" onClick={() => onNavigate?.()}>
            <Plus aria-hidden />
            Create organization
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
