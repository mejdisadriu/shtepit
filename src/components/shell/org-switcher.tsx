"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, initials } from "@/lib/utils";
import type { ShellOrganization, ShellOrganizationOption } from "./types";

type OrgSwitcherProps = {
  organization: ShellOrganization;
  organizations: ShellOrganizationOption[];
  className?: string;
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
  const { app: t } = useAppLocale();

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
        aria-label={t.shell.switchOrg}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-brand text-[11px] font-bold text-brand-foreground shadow-subtle">
          {initials(organization.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-foreground">
            {organization.name}
          </span>
          <span className="block truncate text-[10px] font-medium text-muted-foreground">
            {t.brand.name} {t.brand.tagline}
          </span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{t.shell.organizations}</DropdownMenuLabel>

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
                {t.roles[item.role]}
              </span>
            </span>
            {item.slug === organization.slug ? (
              <Check className="size-4 shrink-0 text-brand" strokeWidth={2} aria-hidden />
            ) : null}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/organizations/new" onClick={() => onNavigate?.()}>
            <Plus aria-hidden strokeWidth={1.75} />
            {t.shell.createOrg}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
