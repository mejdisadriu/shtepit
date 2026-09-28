"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { NAV_GROUPS, activeItemKey, hrefFor, isNavItemVisible } from "@/lib/config/navigation";
import type { Role } from "@/lib/authz/roles";
import { cn } from "@/lib/utils";

type SidebarNavProps = {
  orgSlug: string;
  role: Role;
  onNavigate?: () => void;
};

export function SidebarNav({ orgSlug, role, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const active = activeItemKey(orgSlug, pathname);
  const { app: t } = useAppLocale();

  return (
    <nav className="flex flex-col gap-6 px-3 py-4" aria-label="Main">
      {NAV_GROUPS.map((group) => (
        <div key={group.key}>
          <p className="px-2.5 pb-1.5 text-[10px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
            {t.nav.groups[group.key] ?? group.label}
          </p>

          <ul className="space-y-0.5">
            {group.items.map((item) => {
              if (!isNavItemVisible(item, role)) return null;
              const href = hrefFor(orgSlug, item);
              const isActive = active === item.key;
              const Icon = item.icon;

              // Planned modules are shown, never linked. A disabled row is
              // honest; a link to an empty page is not.
              if (!href) {
                return (
                  <li key={item.key}>
                    <span
                      className="flex cursor-default items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-[13px] text-muted-foreground/55"
                      title={`${t.nav.items[item.key] ?? item.label} — ${t.nav.notAvailableYet}`}
                    >
                      <Icon className="size-[18px] shrink-0" strokeWidth={1.65} aria-hidden />
                      <span className="truncate font-semibold">{t.nav.items[item.key] ?? item.label}</span>
                      <span className="ml-auto text-[10px] font-medium tracking-wide text-muted-foreground/50">
                        {t.nav.soon}
                      </span>
                    </span>
                  </li>
                );
              }

              return (
                <li key={item.key}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "agency-sidebar-link flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-[13px] transition-colors",
                      isActive && "bg-brand-subtle",
                    )}
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.65} aria-hidden />
                    <span className="truncate font-semibold">{t.nav.items[item.key] ?? item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
